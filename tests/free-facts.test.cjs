// tests/free-facts.test.cjs — v-free-facts (المالك ٢٢ ديسمبر، بعد مراجعة رسائل المستخدمين: «المعلومات غير كافية وليست دقيقة،
// وفيه عن شخصيّات سياسيّة ودينيّة وغيرها»). السلسلة المجّانيّة بلا بحث حيّ فتجيب «من هو فلان؟» من ذاكرة النموذج وحدها. يثبّت:
// السؤال الموسوعيّ يُلتقط موضوعه، مقدّمة مقالته تُلحق مرجعًا بترويسة FREE_NOTE نفسها وبسطرَي حالة قراءة الروابط، غير الموسوعيّ
// وعطل الموسوعة لا يغيّران شيئًا، وقاعدة الدقّة تصل نظام السلسلة المجّانيّة.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const ff = require(path.join(root, 'api/_lib/free-facts.js'));

const trailLine = (name, input, result) => ({ text: 'قرأتُ ' + input.url, k: 'trFetch', p: { h: input.url } });
const WIKI = { query: { pages: {
  9: { pageid: 9, index: 2, title: 'زايد (توضيح)', extract: 'زايد قد يشير إلى: عدّة أشخاص وأماكن تحمل هذا الاسم في دولة الإمارات العربيّة المتّحدة وخارجها من أعلام ومدن.' },
  7: { pageid: 7, index: 1, title: 'زايد بن سلطان آل نهيان', extract: 'الشيخ زايد بن سلطان آل نهيان (1918 – 2 نوفمبر 2004) هو مؤسّس دولة الإمارات العربيّة المتّحدة وأوّل رئيس لها.' },
} } };

test('الموضوع: أسئلة الأشخاص والجهات والمفاهيم بالفصحى والخليجيّ والإنجليزيّ', () => {
  const yes = {
    'من هو محمد بن زايد؟': 'محمد بن زايد',
    'ومن هو ابن تيمية': 'ابن تيمية',
    'منو الشيخ محمد بن راشد [صوت]': 'الشيخ محمد بن راشد',
    'مين هي فيروز': 'فيروز',
    'ابا معلومات عن الشيخ زايد بن سلطان': 'الشيخ زايد بن سلطان',
    'حدثني عن الدولة العثمانية بالتفصيل': 'الدولة العثمانية',
    'ما هو الذكاء الاصطناعي؟': 'الذكاء الاصطناعي',
    'متى ولد صلاح الدين الأيوبي': 'صلاح الدين الأيوبي',
    'كم عمر كريستيانو رونالدو': 'كريستيانو رونالدو',
    'who is Angela Merkel?': 'Angela Merkel',
  };
  for (const q of Object.keys(yes)) assert.equal(ff.factSubject(q), yes[q], q);
});

test('الموضوع: ما ليس موسوعيًّا لا يُلتقط — المخاطَب، الرأي، الفتوى، السعر، الكود، الرابط، الطويل', () => {
  for (const q of ['من انت', 'ما هو رأيك في الموضوع', 'ما هي أفضل طريقة للمذاكرة', 'ما حكم صيام يوم الجمعة', 'ما هو سعر الذهب اليوم',
    'ابا بهارات أندومي بلدك رامن وردي', 'اكتب لي كود بايثون', 'تأمين السيارة كم', 'من هو صاحب https://example.com', 'ما هو x = {a: 1}',
    'من هو ' + 'فلان '.repeat(60), '', null]) assert.equal(ff.factSubject(q), '', String(q).slice(0, 40));
});

test('العنوان: واجهة الموسوعة العامّة بلغة الموضوع، والموضوع مرمَّز', () => {
  const u = ff.apiUrl('محمد بن زايد', ff.wikiLang('محمد بن زايد'));
  assert.ok(u.startsWith('https://ar.wikipedia.org/w/api.php?'));
  assert.ok(u.includes('gsrsearch=' + encodeURIComponent('محمد بن زايد')) && u.includes('exintro=1') && u.includes('explaintext=1'));
  assert.equal(ff.wikiLang('Angela Merkel'), 'en');
  assert.equal(ff.pageUrl('زايد بن سلطان', 'ar'), 'https://ar.wikipedia.org/wiki/' + encodeURIComponent('زايد_بن_سلطان'));
});

test('lookup: بترتيب البحث، بلا صفحات التوضيح، وأيّ عطل = []', async () => {
  const got = await ff.lookup('زايد', async () => WIKI);
  assert.equal(got.length, 1);
  assert.equal(got[0].title, 'زايد بن سلطان آل نهيان');
  assert.ok(got[0].text.includes('1918'));
  assert.deepEqual(await ff.lookup('س', async () => { throw new Error('timeout'); }), []);
  assert.deepEqual(await ff.lookup('س', async () => null), []);
  assert.deepEqual(await ff.lookup('س', async () => ({ query: {} })), []);
});

test('preFacts: السؤال الموسوعيّ يُلحق مرجعه بآخر رسالة ويبثّ الحالة وسطر الأثر — بمفاتيح قراءة الروابط نفسها', async () => {
  const sent = [], urls = [];
  const convo = [{ role: 'assistant', content: 'أهلًا' }, { role: 'user', content: 'من هو الشيخ زايد بن سلطان؟' }];
  const out = await ff.preFacts({ convo, read: 0 }, { send: (e) => sent.push(e), trailLine, fetchJson: async (u) => { urls.push(u); return WIKI; } });
  assert.equal(out.facts, 1);
  assert.equal(urls.length, 1, 'نداء واحد للموسوعة');
  assert.equal(sent[0].k, 'stFetchPage');
  assert.ok(/^↳ /.test(sent[1].status) && sent[1].cmd.startsWith('https://ar.wikipedia.org/wiki/'));
  const last = out.convo[1];
  assert.equal(last.content[0].text, 'من هو الشيخ زايد بن سلطان؟', 'كلام المستخدم كما هو');
  assert.ok(last.content[1].text.includes('[قرأ التطبيق هذا المحتوى الآن من https://ar.wikipedia.org/wiki/'), 'الترويسة التي تفهمها FREE_NOTE');
  assert.ok(last.content[1].text.includes('1918') && last.content[1].text.includes(ff.REF_RULE));
  assert.equal(convo[1].content, 'من هو الشيخ زايد بن سلطان؟', 'الأصل لا يُمسّ');
  assert.ok(require(path.join(root, 'api/_lib/free-chain.js')).FREE_NOTE.includes('[قرأ التطبيق هذا المحتوى الآن من …]'));
});

test('preFacts: لا يغيّر شيئًا — غير موسوعيّ، رابط قُرئ، صورة، لا نتيجة، عطل', async () => {
  const mk = (t) => [{ role: 'user', content: t }];
  const run = async (pre, extra) => { const sent = []; let calls = 0; const out = await ff.preFacts(pre, Object.assign({ send: (e) => sent.push(e), trailLine, fetchJson: async () => { calls++; return WIKI; } }, extra)); return { out, sent, calls }; };
  let c = mk('كيف حالك اليوم'), r = await run({ convo: c, read: 0 });
  assert.ok(r.out.convo === c && r.calls === 0 && r.sent.length === 0, 'غير موسوعيّ: لا نداء ولا حالة');
  c = mk('من هو زايد'); r = await run({ convo: c, read: 1 });
  assert.ok(r.out.convo === c && r.calls === 0 && r.out.read === 1, 'رابط قُرئ');
  r = await run({ convo: c, read: 0 }, { skip: true });
  assert.ok(r.out.convo === c && r.calls === 0, 'صورة');
  r = await run({ convo: c, read: 0 }, { fetchJson: async () => ({ query: { pages: {} } }) });
  assert.ok(r.out.convo === c && r.out.facts === 0, 'لا نتيجة');
  r = await run({ convo: c, read: 0 }, { fetchJson: async () => { throw new Error('down'); } });
  assert.ok(r.out.convo === c && r.out.facts === 0, 'عطل الموسوعة');
  r = await run(null);
  assert.equal(r.out.facts, 0, 'مدخل فارغ لا يرمي');
});

test('قاعدة الدقّة: بلا اسم مزوّد، وتصل نظام السلسلة المجّانيّة بعد قراءة الروابط', () => {
  assert.ok(/لا تخترع/.test(ff.ACCURACY_NOTE) && /غير متأكّد/.test(ff.ACCURACY_NOTE) && /الدينيّة والسياسيّة/.test(ff.ACCURACY_NOTE));
  assert.equal(/claude|gpt|gemini|groq|openai|ويكيبيديا|wikipedia/i.test(ff.ACCURACY_NOTE), false);
  const chat = fs.readFileSync(path.join(root, 'api/_lib/chat.js'), 'utf8');
  assert.ok(chat.includes("require('./free-facts.js').preFacts(await require('./free-read.js').preRead({ convo, send, fetchPage, trailLine }), { send, trailLine, skip: lastUserHasImage })"));
  assert.ok(chat.includes("+ require('./free-facts.js').ACCURACY_NOTE"));
});
