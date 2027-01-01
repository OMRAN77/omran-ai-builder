// v-claude-56 (المالك ١ يناير ٢٠٢٧: «أضف 5.6 ونظّف»): Opus 5.6 وSonnet 5.6 (صدرا ٢١ ديسمبر بسعر 5.5) في منتقي المالك والخادم — بلا تغيير أيّ
// افتراضيّ (باب الإنفاق). والتنظيف: gpt-5-mini وnvidia/nemotron-3-super-120b-a12b:free ميّتان في فحص الموديلات الحيّ (٢٧ ديسمبر، #1225).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const NEW = [['claude-opus-5-6', 'Opus 5.6', 'anthropic/claude-opus-5.6'], ['claude-sonnet-5-6', 'Sonnet 5.6', 'anthropic/claude-sonnet-5.6']];

test('١. الخادم يقبل 5.6 بالمعرّف المباشر وبصيغة الوسيط، والافتراضيّ لم يتغيّر', () => {
  const chat = read('api/_lib/chat.js');
  for (const [id, label, or] of NEW) assert.ok(chat.includes("'" + id + "': { label: '" + label + "', or: '" + or + "' }"), id);
  assert.ok(chat.includes("if (!id) id = 'claude-opus-5-5';"), 'افتراضيّ المالك Opus 5.5 كما هو');
  assert.ok(chat.includes("claude: 'anthropic/claude-haiku-4.5',"), 'افتراضيّ المحادثة الاقتصاديّ كما هو');
  assert.ok(read('api/_lib/agent.js').includes("const AGENT_DEFAULT = 'claude-opus-5-5';"), 'افتراضيّ الوكيل كما هو');
});

test('٢. الجهد وعرض التفكير والسعر تعامل 5.6 كـ5.5', () => {
  const ot = require(path.join(root, 'api/_lib/owner-think.js'));
  assert.deepEqual(ot.claudeEffortFields('claude-opus-5-6', 'high'), ot.claudeEffortFields('claude-opus-5-5', 'high'));
  assert.deepEqual(ot.claudeEffortFields('claude-sonnet-5-6', 'xhigh'), ot.claudeEffortFields('claude-sonnet-5-5', 'xhigh'));
  const loop = read('api/_lib/owner-loop.js');
  const re = new RegExp(loop.match(/const DISPLAY_RE = \/(.+?)\/;/)[1]);
  for (const [id] of NEW) assert.ok(re.test(id), 'عرض التفكير: ' + id);
  assert.ok(re.test('claude-opus-5-5') && !re.test('claude-haiku-4-5'));
  const cm = require(path.join(root, 'api/_lib/cost-meter.js'));
  const u = { input: 1e6, output: 1e6 };
  assert.equal(cm.tokenCostUsd('claude-opus-5-6', u), cm.tokenCostUsd('claude-opus-5-5', u));
  assert.equal(cm.tokenCostUsd('anthropic/claude-opus-5.6', { cacheRead: 1e6 }), cm.tokenCostUsd('anthropic/claude-opus-5.5', { cacheRead: 1e6 }));
  assert.equal(cm.tokenCostUsd('claude-sonnet-5-6', u), cm.tokenCostUsd('claude-sonnet-5-5', u));
  assert.equal(cm.tokenCostUsd('claude-opus-5', u), 30, 'Opus 5 القديم بسعره');
});

test('٣. منتقي المالك يعرض 5.6 في المجموعة الرئيسيّة، وغير المالك على قائمته كما هي', () => {
  const modes = read('js/modes.js');
  for (const [id, label] of NEW) assert.ok(modes.includes("['" + id + "','" + label + "']"), 'modes: ' + id);
  assert.ok(modes.includes("def:'claude-opus-5-5',"), 'الافتراضيّ كما هو');
  const a29 = read('js/app-29-claude-model.js');
  const owner = a29.match(/var OWNER_IDS = \[([^\]]+)\]/)[1];
  for (const [id] of NEW) assert.ok(owner.includes("'" + id + "'"), 'OWNER_IDS: ' + id);
  assert.ok(a29.includes("var IDS = ['claude-opus-5-5', 'claude-sonnet-5', 'claude-haiku-4-5', 'claude-fable-5-1'];"), 'قائمة غير المالك حرفيًّا');
  const bundle = read('js/app.bundle.js') + read('js/app.late.js');
  assert.ok(bundle.includes("'claude-opus-5-6'"), 'الحزمة مبنيّة');
  assert.match(read('api/_lib/provider-level.js'), /const LANDSCAPE_NOTE = '[^']*Opus 5\.6 وSonnet 5\.6/);
});

test('٤. التنظيف: لا gpt-5-mini ولا Nemotron 3 Super في ما يناديه التطبيق، ومن حفظه قديمًا يهاجر إلى الحيّ', () => {
  for (const f of ['api/_lib/_oa-light.js', 'api/_lib/openai.js']) assert.ok(!read(f).includes('gpt-5-mini'), f);
  assert.deepEqual(require(path.join(root, 'api/_lib/_oa-light.js')).OA_LIGHT_MODELS, ['gpt-6-luna', 'gpt-4.1-mini']);
  const DEAD = 'nvidia/nemotron-3-super-120b-a12b:free';
  assert.ok(!read('api/_lib/tier.js').includes(DEAD), 'السلسلة المجّانيّة');
  assert.ok(!read('js/partials-settings.js').includes(DEAD), 'منسدلة الإعدادات');
  const ft = read('js/app-10-features.js');
  const i = ft.indexOf('(function migrateOpenrouterModel(){'), j = ft.indexOf('})();', i) + 5;
  const run = (saved) => {
    const store = { aiapp_openrouter_model: saved };
    const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, val) => { store[k] = String(val); } };
    new Function('localStorage', '__swallow', ft.slice(i, j))(ls, () => {});
    return store.aiapp_openrouter_model;
  };
  const LIVE = 'nvidia/nemotron-3-ultra-550b-a55b:free';
  assert.equal(run(DEAD), LIVE, 'من اختاره من المنسدلة');
  assert.equal(run('meta-llama/llama-3.3-70b-instruct:free'), LIVE, 'الترحيل الأقدم لا يقود إلى اسم ميّت');
  assert.equal(run(LIVE), LIVE);
  const v = Number((read('index.html').match(/partials-settings\.js\?v=(\d+)/) || [])[1]);
  assert.ok(v > 717, 'كسر كاش الجزء بعد تغييره');
});
