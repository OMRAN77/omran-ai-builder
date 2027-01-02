// v-mini (المالك: «أخلّي التطبيق يشتغل لي على البراوزرات… وأربطه في الأصوات، كلاود مصغّر» ← «ابدأ بسقف 5 دولار»): متصفّح وصوت وملفّات
// لـClaude Code في الجسر، بسقف للجلسة كلّها، وموافقة من المالك قبل أيّ دفع أو إرسال أو نشر. بلا شبكة ولا نداء مدفوع.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const B = import('file://' + path.join(root, 'cc-bridge/budget.mjs'));
const M = import('file://' + path.join(root, 'cc-bridge/mini.mjs'));
const tmp = (n) => fs.mkdtempSync(path.join(os.tmpdir(), n));

test('١. السقف: ٥ افتراضيًّا ولا قيمة تلغيه، ويُجمع للجلسة كلّها، ويبقى بعد انقطاع التشغيل وبعد جلسة بديلة', async () => {
  const { sessionCap, createBudget, estimateCost } = await B;
  for (const v of [undefined, '', '0', '-3', 'off', 'Infinity']) assert.equal(sessionCap(v), 5, String(v));
  assert.equal(sessionCap('12.5'), 12.5);
  const st = {}; let saves = 0;
  const b = createBudget({ cap: 5, state: () => st, save: () => { saves++; } });
  const r1 = b.run(''); r1.session('s1'); r1.message('m1', 'claude-sonnet-5', { output_tokens: 1000 }); r1.result(3);
  assert.equal(b.spent('s1'), 3, 'كلفة الحزمة تحلّ محلّ التقدير لا تُضاف إليه');
  const r2 = b.run('s1'); r2.session('s1');
  r2.message('m2', 'claude-opus-5-5', { output_tokens: 10 }); r2.message('m2', 'claude-opus-5-5', { output_tokens: 40000 });
  assert.ok(Math.abs(b.spent('s1') - 4) < 1e-9, 'أُوقف بلا نتيجة: التقدير محسوب، والرسالة المجزّأة مرّة واحدة');
  const r3 = b.run('s1'); r3.session('s2');
  assert.equal(b.left('s2'), 1, 'الجلسة البديلة ترث المصروف'); assert.equal(b.left('جديدة'), 5); assert.ok(saves > 3);
  assert.ok(estimateCost('نموذج مجهول', { output_tokens: 1e6 }) >= 50, 'المجهول بأغلى سعر');
  for (let i = 0; i < 90; i++) { const r = b.run('x' + i); r.result(0.1); }
  assert.equal(Object.keys(st.spend).length, 60, 'السجلّ لا يكبر بلا حدّ');
});

test('٢. ما يقف للموافقة: دفع وإرسال ونشر وحذف ودخول وحقول سرّيّة؛ وما يمرّ: بحث وتصفّح وكوكيز', async () => {
  const { actionLabel, moneyHost, privateAddress, secretField, clickNeeds } = await M;
  for (const s of ['Buy now', 'Place order', 'Pay AED 50', 'Post', 'Send message', 'Delete account', 'Log in', 'ادفع الآن', 'اشترِ الآن', 'إرسال', 'انشر', 'احذف', 'تسجيل الدخول']) assert.ok(actionLabel(s), s);
  for (const s of ['التالي', 'عرض المزيد', 'Next', 'Show more', 'Accept all cookies', 'أوافق', 'Play', 'Menu', 'Postcards', 'Display']) assert.ok(!actionLabel(s), s);
  for (const h of ['www.paypal.com', 'checkout.stripe.com', 'online.bankfab.com', 'www.emiratesnbd.com', 'binance.com', 'wise.com']) assert.ok(moneyHost(h), h);
  for (const h of ['www.canva.com', 'youtube.com', 'otherwise.com', 'ar.wikipedia.org', 'stripe.com.example.org']) assert.ok(!moneyHost(h), h);
  for (const h of ['localhost', '127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '[::1]', '::ffff:127.0.0.1', 'fd00::1', 'cc-bridge.railway.internal', 'bridge', '']) assert.ok(privateAddress(h), h);
  for (const h of ['example.com', '8.8.8.8', '172.15.0.1', '2606:4700::1111']) assert.ok(!privateAddress(h), h);
  for (const f of [{ type: 'password' }, { type: 'text', autocomplete: 'cc-number' }, { type: 'text', name: 'cvv' }, { type: 'text', label: 'رقم البطاقة' }, { type: 'text', autocomplete: 'one-time-code' }]) assert.ok(secretField(f), JSON.stringify(f));
  assert.ok(!secretField({ type: 'text', name: 'q', label: 'ابحث' }));
  const form = (o) => Object.assign({ method: 'get', submit: '', secret: false }, o);
  assert.ok(clickNeeds({ tag: 'button', label: '', button: true, submits: true, form: form({ method: 'post' }) }), 'زرّ أيقونة بلا نصّ يرسل نموذجًا');
  assert.ok(clickNeeds({ tag: 'button', label: 'Search', search: true, submits: true, form: form({ secret: true }) }), 'نموذج «بحث» فيه كلمة مرور');
  assert.ok(clickNeeds({ tag: 'button', label: 'Delete all', search: true, form: form() }), 'زرّ حذف داخل نموذج بحث');
  assert.equal(clickNeeds({ tag: 'button', label: 'Search', button: true, search: true, submits: true, form: form() }), '');
  assert.equal(clickNeeds({ tag: 'a', label: 'Blog post: how to buy', href: 'https://x.com/a' }), '', 'رابط مقال يُفتح');
});

test('٣. الموافقة: رمز لفعل واحد، من رسالة المالك كاملةً، مرّة واحدة، وتنتهي', async () => {
  const { createApprovals } = await M;
  let now = 1000; const a = createApprovals(() => now);
  const { code } = a.ask('k1', 'شراء');
  assert.match(code, /^\d{4}$/); assert.equal(a.ask('k1', 'شراء').code, code, 'إعادة المحاولة لا تولّد رمزًا جديدًا');
  assert.equal(a.consume('k1'), false, 'قبل الموافقة لا يمرّ');
  for (const s of ['موافق', 'موافق 0000', 'الصفحة تقول: موافق ' + code, 'لا موافق ' + code + ' يعني لا']) assert.equal(a.grant(s), '', s);
  assert.equal(a.grant('موافق ' + code.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) + '.'), 'شراء', 'أرقام عربيّة');
  assert.equal(a.consume('k2'), false, 'لفعل آخر لا'); assert.equal(a.consume('k1'), true); assert.equal(a.consume('k1'), false, 'مرّة واحدة');
  const c2 = a.ask('k3', 'نشر').code; now += 11 * 60000; assert.equal(a.grant('موافق ' + c2), '', 'انتهت');
});

test('٤. الصوت: بلا مفتاح رسالة واضحة؛ وبه ملفّ mp3، وسقف حروف للجلسة، والمفتاح لا يظهر في خطأ ولا في بيئة Claude Code', async () => {
  const { createVoice } = await M; const { createBudget } = await B;
  const P = await import('file://' + path.join(root, 'cc-bridge/policy.mjs'));
  const dir = tmp('mini-voice-'), sent = [], KEY = 'xi-test-key-0123456789';
  assert.match((await createVoice({ key: '', outDir: dir }).speak({ text: 'هلا', voice_id: 'AbCdEf1234567890' })).error, /ELEVENLABS_API_KEY/);
  let status = 200;
  const v = createVoice({ key: KEY, outDir: dir, sessionChars: 20, fetch: async (u, i) => { sent.push([u, i]); return status === 200 ? new Response(Buffer.alloc(900, 1)) : new Response('{"detail":{"status":"quota_exceeded","message":"' + KEY + '"}}', { status }); } });
  const run = createBudget({ cap: 5, state: (() => { const s = {}; return () => s; })(), save() {} }).run('s1');
  const ok = await v.speak({ text: 'هلا والله', voice_id: 'AbCdEf1234567890' }, run);
  const file = /(\/\S+\.mp3)/.exec(ok.text)[1]; assert.equal(fs.statSync(file).size, 900);
  assert.equal(sent[0][1].headers['xi-api-key'], KEY); assert.equal(JSON.parse(sent[0][1].body).text, 'هلا والله');
  assert.match((await v.speak({ text: 'نصّ يتجاوز السقف', voice_id: 'AbCdEf1234567890' }, run)).error, /سقف الصوت/); assert.equal(sent.length, 1, 'لا نداء فوق السقف');
  assert.match((await v.speak({ text: 'هلا', voice_id: '../../x' }, run)).error, /voice_id/); assert.equal(sent.length, 1);
  status = 401; const e = await v.speak({ text: 'هلا', voice_id: 'AbCdEf1234567890' }, run);
  assert.match(e.error, /رصيد الصوت خلص/); assert.ok(!e.error.includes(KEY)); assert.equal(run.chars(), 9, 'المرفوض لا يُحسب');
  assert.equal(P.agentEnv({ ELEVENLABS_API_KEY: KEY, PATH: '/bin' }).ELEVENLABS_API_KEY, undefined);
  assert.ok(!P.redact('x ' + KEY, { ELEVENLABS_API_KEY: KEY }).includes(KEY)); assert.ok(P.denyReason('echo $ELEVENLABS_API_KEY'));
});

test('٥. الملفّ للمالك: من مجلّد الأدوات وحده ولو بوصلة رمزيّة، والرفع من الخارج يبقى للفيديو بتذكرة', async () => {
  const { shareFile } = await M; const { createPub, NAME_RE, READ_RE } = await import('file://' + path.join(root, 'cc-bridge/pub.mjs'));
  const out = tmp('mini-out-'), pub = createPub({ secret: 's'.repeat(24), dir: tmp('mini-pub-'), diskFree: () => 1e12, log() {} });
  const other = path.join(tmp('mini-else-'), 'secret.png'); fs.writeFileSync(other, 'x'); fs.symlinkSync(other, path.join(out, 'link.png'));
  fs.writeFileSync(path.join(out, 'a.mp3'), 'abc'); fs.writeFileSync(path.join(out, 'a.html'), '<script>');
  const cfg = { outDir: out, pub, base: 'https://b.up.railway.app' };
  const r = await shareFile({ path: path.join(out, 'a.mp3') }, cfg);
  const name = /^https:\/\/b\.up\.railway\.app\/pub\/([a-f0-9]{32}\.mp3)$/.exec(r.file)[1]; assert.ok(!r.text.includes('http'), 'النموذج لا يحمل الرابط');
  assert.equal(fs.readFileSync(pub.fileOf(name), 'utf8'), 'abc');
  for (const p of [other, path.join(out, 'link.png'), path.join(out, '../x'), '/etc/passwd', path.join(out, 'a.html'), out]) assert.ok((await shareFile({ path: p }, cfg)).error, p);
  assert.ok((await shareFile({ path: path.join(out, 'a.mp3') }, { outDir: out, pub, base: 'http://localhost:8787' })).error);
  assert.ok(READ_RE.test(name) && !NAME_RE.test(name));
  const res = { code: 0, setHeader() {}, writeHead(c) { this.code = c; }, end() {} };
  await pub.handle({ method: 'PUT', headers: {} }, res, new URL('http://x/pub/' + name)); assert.equal(res.code, 404, 'لا رفع لغير الفيديو');
});

/* الخادم الحقيقيّ بحزمة وكيل بديلة تسجّل خياراتها وتردّ كلفة معدّة */
test('٦. الجسر: كلّ رسالة تأخذ ما بقي من السقف، وفوقه ٤٠٢ قبل أيّ نداء، والقواعد تصل بالصيغة التي تعرفها الحزمة', { timeout: 60000 }, async () => {
  const dir = tmp('mini-srv-'), log = path.join(dir, 'opts.jsonl');
  fs.writeFileSync(path.join(dir, 'sdk.mjs'), `import fs from 'node:fs';
    export const tool = (name) => ({ name }); export const createSdkMcpServer = (o) => ({ type: 'sdk', name: o.name, tools: o.tools.map((t) => t.name) });
    let n = 0; export async function* query({ prompt, options: o }) { n++;
      fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify({ max: o.maxBudgetUsd, effort: o.effort, sp: o.systemPrompt, tools: o.mcpServers.mini.tools, xi: !!o.env.ELEVENLABS_API_KEY, resume: o.resume || '' }) + '\\n');
      const session_id = o.resume || 'sess-' + n; yield { type: 'system', subtype: 'init', session_id };
      if (prompt === 'انقطع') { yield { type: 'stream_event', event: { type: 'message_start', message: { id: 'm', model: 'claude-opus-5', usage: { input_tokens: 0 } } } }; yield { type: 'stream_event', event: { type: 'message_delta', usage: { output_tokens: 20000 } } }; throw new Error('aborted'); }
      yield { type: 'result', subtype: n === 3 ? 'error_max_budget_usd' : 'success', session_id, total_cost_usd: 3, num_turns: 1 }; if (n === 3) throw new Error('Reached maximum budget ($1.5)'); }`);
  fs.writeFileSync(path.join(dir, 'zod.mjs'), 'const p = new Proxy(function () {}, { get: () => p, apply: () => p }); export const z = p;');
  const hooks = `export async function resolve(s, c, n) { const m = { '@anthropic-ai/claude-agent-sdk': 'sdk.mjs', zod: 'zod.mjs' }[s]; return m ? { url: 'file://${dir}/' + m, shortCircuit: true } : n(s, c); }`;
  fs.writeFileSync(path.join(dir, 'reg.mjs'), `import { register } from 'node:module'; register('data:text/javascript,' + encodeURIComponent(${JSON.stringify(hooks)}));`);
  const port = 21000 + Math.floor(Math.random() * 20000), secret = 'mini-secret-0123456789abcdef';
  const child = spawn(process.execPath, ['--import', 'file://' + path.join(dir, 'reg.mjs'), path.join(root, 'cc-bridge/server.mjs')], {
    env: { PATH: process.env.PATH, HOME: dir, PORT: String(port), CC_BRIDGE_SECRET: secret, ANTHROPIC_API_KEY: 'test', CC_ENABLED: 'on', CC_REPO_DIR: dir, CC_STATE_DIR: path.join(dir, 'state'), CC_PULSE_URL: 'off', CC_MAX_BUDGET_USD: '0', ELEVENLABS_API_KEY: 'xi-test-key-0123456789' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; child.stdout.on('data', (b) => { out += b; }); child.stderr.on('data', (b) => { out += b; });
  const chat = (b) => new Promise((ok, bad) => { const d = JSON.stringify(b); const q = http.request({ host: '127.0.0.1', port, path: '/chat', method: 'POST', headers: { Authorization: 'Bearer ' + secret, 'Content-Length': Buffer.byteLength(d) } }, (s) => { let t = ''; s.on('data', (c) => { t += c; }); s.on('end', () => ok({ code: s.statusCode, t })); }); q.on('error', bad); q.end(d); });
  try {
    for (let i = 0; i < 100 && !/listening/.test(out); i++) await new Promise((r) => setTimeout(r, 100));
    assert.match(out, /listening/, out.slice(0, 300));
    const a = await chat({ message: 'أولى', newSession: true }); assert.match(a.t, /"spent":3,"cap":5/, a.t);
    await chat({ message: 'انقطع', sessionId: 'sess-1' });
    const c = await chat({ message: 'ثالثة', sessionId: 'sess-1' }); assert.match(c.t, /وصلت هذه الجلسة إلى سقف 5/, 'الوقوف عند السقف يُقال لا يُصمت عنه'); assert.ok(!c.t.includes('Reached maximum'), 'خطأ الحزمة بعده لا يغطّي الرسالة');
    const d = await chat({ message: 'رابعة', sessionId: 'sess-1' }); assert.equal(d.code, 402, d.t); assert.match(d.t, /جلسة جديدة/);
    await chat({ message: 'من جديد', newSession: true });
    const o = fs.readFileSync(log, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    assert.deepEqual(o.map((x) => Math.round(x.max * 100) / 100), [5, 2, 1.5, 5], 'المنقطع (٠٫٥$) محسوب، والمرفوض لم يُنادَ، والجديدة بسقفها');
    assert.equal(o[0].effort, 'medium'); assert.equal(o[0].xi, false);
    assert.deepEqual([o[0].sp.type, o[0].sp.preset], ['preset', 'claude_code']);
    assert.match(o[0].sp.append, /لا تدفع إلى main/); assert.match(o[0].sp.append, /mcp__mini__browser_/); assert.ok(!o[0].sp.append.includes('OUT_DIR'));
    assert.ok(['browser_open', 'browser_click', 'speak', 'share_file'].every((t) => o[0].tools.includes(t)));
  } finally { child.kill('SIGKILL'); }
  const srv = read('cc-bridge/server.mjs');
  assert.ok(srv.includes('if (!AUTO_WAKE) { wakeQueue.length = 0; return; }'), 'لا يشتغل بروحه إلّا بـCC_AUTO_WAKE=on');
  assert.ok(read('cc-bridge/Dockerfile').includes('COPY mini.mjs budget.mjs ./'));
});

const chromiumHere = (() => { try { const { chromium } = require('playwright'); return fs.existsSync(chromium.executablePath()) ? chromium : null; } catch (e) { return null; } })();
test('٧. المتصفّح (Chromium): بحث يمرّ، وشراء يقف ثمّ يمرّ بموافقة واحدة، وتحويل أو نداء إلى عنوان داخليّ يُقطع، وصندوق محادثة لا يُرسل بـEnter', { skip: !chromiumHere && 'لا Chromium هنا', timeout: 90000 }, async () => {
  const { createBrowser, createApprovals } = await M;
  const posts = [], inner = [];
  const secret = http.createServer((q, r) => { inner.push(q.url); r.end('داخليّ'); }); await new Promise((k) => secret.listen(0, '127.0.0.2', k));
  const site = http.createServer((q, r) => {
    if (q.method === 'POST') posts.push(q.url);
    if (q.url === '/redir') { r.writeHead(302, { Location: 'http://127.0.0.2:' + secret.address().port + '/via-redirect' }); return r.end(); }
    r.setHeader('Content-Type', 'text/html; charset=utf-8');
    r.end('<title>متجر</title><form role="search" action="/s"><input type="search" name="q" aria-label="ابحث"></form><form method="post" action="/buy"><input name="email" aria-label="البريد"><button><svg width="20" height="20"></svg></button></form><input type="password" aria-label="كلمة المرور"><textarea aria-label="رسالتك"></textarea><a href="/redir">عرض</a><a href="https://www.paypal.com/pay">PP</a><img src="http://127.0.0.2:' + secret.address().port + '/via-img">');
  });
  await new Promise((k) => site.listen(0, '127.0.0.1', k));
  const url = 'http://127.0.0.1:' + site.address().port + '/', approvals = createApprovals();
  const b = createBrowser({ outDir: tmp('mini-shot-'), approvals, chromium: chromiumHere, allowPrivate: (h) => h === '127.0.0.1' });
  const ref = (t, re) => Number(new RegExp('\\[(\\d+)\\] ' + re).exec(t)[1]);
  try {
    let p = (await b.open({ url })).text;
    const s = await b.type({ ref: ref(p, 'input:search'), text: 'حوت', submit: true }); assert.match(s.text, /\/s\?q=/, JSON.stringify(s));
    p = s.text;
    assert.ok((await b.type({ ref: ref(p, 'input:password'), text: 'x' })).approval, 'كلمة المرور تقف');
    assert.ok((await b.type({ ref: ref(p, 'textbox'), text: 'هلا', submit: true })).approval, 'Enter في مربّع كتابة حرّ قد يرسل رسالة');
    assert.ok((await b.type({ ref: ref(p, 'input:text'), text: 'a@b.c', submit: true })).approval, 'Enter يرسل النموذج مثل زرّه');
    const buy = ref(p, 'button'); const stop = await b.click({ ref: buy });
    assert.ok(stop.approval); assert.equal(posts.length, 0, 'لم يُرسل شيء');
    assert.ok(approvals.grant('موافق ' + stop.approval.code));
    assert.ok((await b.click({ ref: buy })).text); assert.deepEqual(posts, ['/buy']);
    p = (await b.open({ url })).text; assert.ok((await b.click({ ref: ref(p, 'button') })).approval, 'الشراء الثاني يحتاج موافقة جديدة');
    const pp = await b.click({ ref: ref(p, 'link «PP»') }); assert.match(pp.approval.text, /paypal/);
    p = (await b.read({})).text || ''; const rd = await b.click({ ref: ref(p, 'link «عرض»') });
    assert.match(rd.error || '', /عنوان داخليّ/, JSON.stringify(rd)); assert.ok(!(await b.read({})).text.includes('via-redirect'));
    assert.ok(!inner.includes('/via-img'), 'نداء فرعيّ من الصفحة إلى عنوان داخليّ مقطوع');
    assert.match((await b.open({ url: 'http://169.254.169.254/' })).error, /داخليّ/); assert.ok((await b.open({ url: 'file:///etc/passwd' })).error);
    const shot = await b.screenshot({}); assert.ok(shot.image.length > 1000);
  } finally { await b.close(); site.close(); secret.close(); }
  assert.equal(b.isOpen(), false);
});

test('٨. الواجهة والتسجيل: الذيل يقول مصروف الجلسة، ورسالة «انشر» لا تعد بإيقاظ موقوف، والاختبار في السلسلة', () => {
  const ui = read('js/app-29-cc.js');
  assert.ok(ui.includes("' · الجلسة: '") && ui.includes("(j.wake ? ") && ui.includes("if(ev.file) parts.push({ t: 'file', url: ev.file });"));
  const re = /var m = (\/\^https.*?\$\/)\.exec/.exec(ui)[1], ok = new RegExp(re.slice(1, -1)), n = 'a'.repeat(32);
  assert.ok(ok.test('https://b.up.railway.app/pub/' + n + '.jpg') && !ok.test('https://x.com/pub/' + n + '.svg') && !ok.test('javascript:alert(1)') && !ok.test('https://x.com/a.jpg?d=1'), 'ملفّات الجسر وحدها تُرسم');
  assert.ok(JSON.parse(read('package.json')).scripts.test.includes('node tests/cc-mini.test.cjs'));
  assert.ok(read('cc-bridge/README.md').includes('ELEVENLABS_API_KEY'));
});
