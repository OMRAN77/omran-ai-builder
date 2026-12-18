// tests/director-variety.test.cjs — v-director-ideas + v-director-app-looks: كلّ فيديو من «مخرج التطبيق» بفكرة ومظهر غير الذي قبله.
// المالك ١٨ ديسمبر: «سويت ٣ فيديوهات وكلهم نفس الافكار فقط الكلام الي يتغير ويعيد اخر شي الكلام… بي استايل ١ الخلفيه الداكنه السوداء»،
// ثمّ: «كل شي الي موجود في التطبيق هذا الي اريده… مااريدك تسويلي اي شي خارجي».
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const DV = require('../api/_lib/director-variety.js');
process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'x'.repeat(24);
const D = require('../api/_lib/app-director.js').__test;
const CAT = require('../api/_lib/app-catalog.js');
const R = () => import('../cc-bridge/render.mjs');

test('١. التوجيه الإخراجيّ: بلا رقم لا توجيه، والزاوية تتغيّر في كلّ فيديو، ولا يتكرّر توجيه حتّى تمرّ كلّها', () => {
  for (const v of [undefined, null, '', true, -1, 1.5, 'abc']) assert.equal(DV.directionFor(v), null, String(v));
  const keys = new Set(), angles = [];
  for (let n = 0; n < 300; n++) { const d = DV.directionFor(n); keys.add(d.key); angles.push(d.key.split('/')[0]); }
  assert.equal(keys.size, 300, 'لا تكرار');
  for (let n = 1; n < 300; n++) assert.notEqual(angles[n], angles[n - 1], 'زاويتان متتاليتان مختلفتان عند ' + n);
  assert.equal(DV.directionFor(DV.TOTAL + 7).key, DV.directionFor(7).key, 'الدورة كاملة ثمّ تعود');
});

test('٢. الأمر: التوجيه وقائمة ما صُنع قبل ومنع تكرار الدعوة — وبلا رقم الأمر القديم حرفيًّا', () => {
  const base = { request: 'فيديو عن التطبيق', lang: 'ar', speaker: 'female', minutes: 2, catalogText: '…' };
  const old = D.buildPrompt(base);
  assert.equal(D.buildPrompt(Object.assign({}, base, { direction: null, avoid: [] })), old, 'عميل قديم = الأمر نفسه');
  const d = DV.directionFor(5);
  const avoid = [{ title: 'جولة في om ai', idea: 'جولة على الشاشات', hook: 'هل تعرف…؟', end: 'جرّب الآن', screens: ['home', 'chat', 'bad id!'] }];
  const p = D.buildPrompt(Object.assign({}, base, { direction: d, avoid }));
  assert.ok(p.includes(d.angle) && p.includes(d.hook) && p.includes(d.tone) && p.includes(d.ending));
  assert.match(p, /الدعوة للتجربة تُقال مرّة واحدة فقط/);
  assert.match(p, /لا تحصر الفيديو في ميزة واحدة/);
  assert.ok(p.includes('«جولة في om ai»') && p.includes('ختم بـ: «جرّب الآن»') && p.includes('home, chat') && !p.includes('bad id!'));
  assert.ok(p.indexOf(d.angle) < p.indexOf('كتالوج التطبيق:'), 'قبل الكتالوج');
  // جزء تالٍ من فيديو طويل: الزاوية والنبرة تبقيان، بلا قائمة ما صُنع قبل
  const p2 = D.buildPrompt(Object.assign({}, base, { minutes: 6, parts: 3, part: 2, direction: d, avoid, outline: [], title: 't', idea: 'i', catalog: { screens: [] } }));
  assert.ok(p2.includes(d.angle) && !p2.includes('«جولة في om ai»') && !p2.includes(d.ending));
  assert.equal(DV.cleanAvoid(Array.from({ length: 10 }, (_, i) => ({ title: 't' + i }))).length, DV.MAX_AVOID);
});

test('٣. «ويعيد اخر شي الكلام»: تعليق مكرّر حرفيًّا يسقط — بطاقة الختام تبقى بنصّها صامتة', () => {
  const sc = [
    { type: 'title', text: 'أهلًا', narration: 'تطبيق واحد يسوّي كلّ شي' },
    { type: 'screen', target: 'chat', narration: 'جرّبه اليوم، وشاركنا النتيجة!' },
    { type: 'screen', target: 'video', narration: 'جرّبه اليوم وشاركنا النتيجة' },
    { type: 'title', text: 'om ai', narration: 'جَرِّبهُ اليوم، وشاركنا النتيجة.' },
    { type: 'screen', target: 'home', narration: 'لا' },
    { type: 'screen', target: 'home', narration: 'لا' },
  ];
  const out = DV.dedupeNarration(sc);
  assert.deepEqual(out.map((s) => s.type + ':' + (s.target || s.text) + ':' + (s.narration ? 1 : 0)), ['title:أهلًا:1', 'screen:chat:1', 'title:om ai:0', 'screen:home:1', 'screen:home:1'], 'الجمل القصيرة جدًّا لا تُقارن');
});

test('٤. طلب الخطّة: الرقم يصل الأمر توجيهًا، والخطّة الراجعة بلا تعليق مكرّر', async () => {
  const bodies = [];
  const plan = { title: 'T', idea: 'I', scenes: [{ type: 'title', text: 'Hi', narration: 'Open the app and try it today' }, { type: 'screen', target: 'video', narration: 'Videos in a minute' }, { type: 'title', text: 'om ai', narration: 'Open the app and try it today!' }] };
  const fetchImpl = async (url, init) => { bodies.push(JSON.parse(init.body)); return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(plan) }] }, finishReason: 'STOP' }] }) }; };
  const d = DV.directionFor(42);
  const r = await D.requestPlan({ request: 'tour', lang: 'en', speaker: 'male', minutes: 1, catalog: CAT.buildCatalog({ lang: 'en' }), apiKey: 'k', env: {}, fetchImpl, sleep: async () => {}, direction: d, avoid: [{ title: 'Old one' }] });
  assert.equal(r.ok, true);
  const prompt = bodies[0].contents[0].parts[0].text;
  assert.ok(prompt.includes(d.angle) && prompt.includes('«Old one»'));
  assert.deepEqual(r.plan.scenes.map((s) => s.narration ? 1 : 0), [1, 1, 0]);
  const src = read('api/_lib/app-director.js');
  assert.match(src, /direction: DV\.directionFor\(body\.variant\), avoid: body\.avoid/);
});

test('٥. الجسر: مظهر الفيديو من التطبيق نفسه — ثيم ثمّ خلفيّة ثمّ ثلاثيّة، ولا يتكرّر داخل النوع حتّى يمرّ كلّه', async () => {
  const M = await R();
  const opts = { skins: ['خشبي', 'غروب', 'مقهى', 'محطّة', 'شتاء'], walls: ['001.jpg', '002.jpg', '003.jpg'], fx: ['galaxy', 'ocean'] };
  assert.equal(M.pickAppLook(undefined, opts), null); assert.equal(M.pickAppLook(3, { skins: [], walls: [], fx: [] }), null);
  const seq = Array.from({ length: 9 }, (_, n) => M.pickAppLook(n, opts));
  assert.deepEqual(seq.map((x) => x.kind), ['skin', 'wall', 'fx', 'skin', 'wall', 'fx', 'skin', 'wall', 'fx']);
  const skins = Array.from({ length: 5 }, (_, k) => M.pickAppLook(k * 3, opts).id);
  assert.equal(new Set(skins).size, 5, 'كلّ الثيمات قبل التكرار: ' + skins);
  assert.deepEqual(M.pickAppLook(1, { skins: [], walls: ['a.jpg'], fx: [] }), { kind: 'wall', id: 'a.jpg' }, 'النوع الغائب يُتخطّى');
  // المانيفست: الرقم يبقى، وبلاه الشكل القديم
  const sc = [{ type: 'title', text: 'a', seconds: 3 }, { type: 'screen', target: 'home', steps: [], seconds: 3 }, { type: 'screen', target: 'chat', steps: [], seconds: 3 }];
  assert.equal(M.validateManifest({ lang: 'ar', scenes: sc, look: 7 }).manifest.look, 7);
  assert.equal('look' in M.validateManifest({ lang: 'ar', scenes: sc }).manifest, false);
  assert.equal('look' in M.validateManifest({ lang: 'ar', scenes: sc, look: -2 }).manifest, false);
  // الانتقالات: بلا رقم كما كانت حرفيًّا، وبرقم مجموعة الفيديو
  const shots = sc.slice(1).concat(sc.slice(1));
  const tr = (look) => M.buildFfmpegArgs(Object.assign(M.validateManifest({ lang: 'ar', scenes: shots }).manifest, look == null ? {} : { look }), '/w').segments[0].args.join(' ').match(/xfade=transition=(\w+)/)[1];
  assert.equal(tr(null), 'smoothright', 'بلا رقم: الانتقال القديم');
  const looks = new Set();
  for (let n = 0; n < M.TRANSITION_SETS.length; n++) looks.add(tr(n));
  assert.ok(looks.size >= 4, [...looks].join(','));
  // لا تصميم خارجيّ: لا ملفّ أشكال، ولا ألوان مخترعة في الجسر
  assert.equal(fs.existsSync(path.join(root, 'cc-bridge/looks.mjs')), false);
  const src = read('cc-bridge/render.mjs');
  assert.ok(src.includes('window.خلفيات.افتح') && src.includes('B.طبّق(B.ثيم(c.id))') && src.includes('await applyBg3D(c.id)') && src.includes("e.lib === 'custom'"));
});

/** متصفّح وهميّ: صفحة التطبيق تجيب appLookOptions بقائمة، وتسجّل ما يُنادى فيها */
function fakeChromium() {
  const st = { calls: [], shots: [], app: 0, card: 0 };
  const mkPage = (kind, n) => ({
    setDefaultTimeout() {}, bringToFront: async () => {}, waitForTimeout: async () => {}, goto: async () => { st.calls.push(kind + ':goto'); }, setContent: async () => { st.calls.push(kind + ':setContent'); },
    evaluate: async (fn, arg) => {
      st.calls.push(kind + ':' + (fn.name || 'anon'));
      if (fn.name === 'appLookOptions') return { skins: ['خشبي', 'غروب'], walls: ['001.jpg'], fx: ['galaxy'] };
      if (fn.name === 'applyAppLook') { st.applied = arg; return {}; }
      if (fn.name === 'addCaption') st.capArg = arg;
      return null;
    },
    screenshot: async (o) => { fs.writeFileSync(o.path, kind + n); st.shots.push(kind + n); },
    close: async () => {},
  });
  const mkCtx = (kind) => ({ addInitScript: async () => {}, newPage: async () => mkPage(kind, kind === 'app' ? ++st.app : ++st.card), close: async () => {} });
  return { st, chromium: { launch: async () => { let k = 0; return { newContext: async () => mkCtx(k++ === 0 ? 'app' : 'card'), close: async () => {} }; } } };
}

test('٦. التصوير برقم: التطبيق يلبس مظهره أوّلًا، وبطاقات العناوين فوق خلفيّته لا صفحة سوداء — وبلا رقم كما كان', async () => {
  const M = await R();
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'dir-looks-'));
  try {
    const scenes = [{ type: 'title', text: 'افتتاح', seconds: 3 }, { type: 'screen', target: 'video', text: 'الفيديو', steps: [], seconds: 3 }, { type: 'title', text: 'ختام', seconds: 3 }];
    const run = async (id, look) => {
      const f = fakeChromium(), logs = [];
      const r = M.createRenderer({ secret: 's'.repeat(32), workDir: work, ffmpeg: 'x', ffprobe: 'x', log: (s) => logs.push(s), sceneTimeoutMs: 2000, concurrency: 1, chromium: f.chromium });
      const j = { id, manifest: M.validateManifest({ lang: 'ar', scenes, look }).manifest, lastLog: [] };
      fs.mkdirSync(path.join(work, 'jobs', id), { recursive: true });
      await r._capture(j);
      return { f, j, logs };
    };
    const a = await run('dlk1', 1);
    assert.deepEqual(a.f.st.applied, { kind: 'wall', id: '001.jpg' });
    assert.equal(a.j.look, 'wall 001.jpg'); assert.ok(a.logs.includes('app look wall 001.jpg'));
    const c = a.f.st.calls;
    assert.ok(c.indexOf('app:applyAppLook') < c.indexOf('app:addTitleCard'), 'المظهر قبل أوّل لقطة');
    assert.equal(c.filter((x) => x === 'app:addTitleCard').length, 2, 'العنوانان في صفحة التطبيق');
    assert.equal(c.includes('card:setContent'), false, 'لا بطاقة سوداء');
    assert.deepEqual(a.f.st.shots, ['app1', 'app1', 'app1']);
    assert.equal(a.f.st.capArg[3], true, 'شريط التعليق بألوان التطبيق');
    const b = await run('dlk0', undefined);
    assert.equal(b.f.st.calls.includes('app:appLookOptions'), false);
    assert.deepEqual(b.f.st.shots, ['card1', 'app1', 'card1'], 'الشكل القديم حرفيًّا');
    assert.equal(b.f.st.capArg[3], false);
  } finally { fs.rmSync(work, { recursive: true, force: true }); }
});

test('٧. العميل: رقم لكلّ فيديو وسجلّ آخر ستّة يصلان الخادم، والرقم في المانيفست — عرض التطبيق وحده لا القصّة', () => {
  const v = read('js/video.js');
  assert.match(v, /var DRV_KEY='aiapp_vd_variant', DRH_KEY='aiapp_vd_history';/);
  assert.match(v, /if\(!story\)\{ look=drVariant\(\); base\.variant=look; base\.avoid=drHistory\(\); \}/);
  assert.match(v, /if\(look!==null\) manifest\.look=look;/);
  assert.match(v, /if\(!story\) drRemember\(plan\);/);
  const ver = Number((read('index.html').match(/\/js\/video\.js\?v=(\d+)/) || [])[1]);
  assert.ok(ver >= 481, 'وسم video.js مرفوع: ' + ver);
});
