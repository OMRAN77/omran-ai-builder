// v-bot-sell (المالك ٢٥ ديسمبر ٢٠٢٦: «سوّيت أكثر من ٧٠ فيديو ومافي مشتركين»): نصّ البوت يبدأ بصاحب الحاجة،
// والفيديو بالنتيجة من أوّل إطار، والدعوة واحدة بسعر الاشتراك الحقيقيّ بدل «ببلاش». بلا شبكة.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const ROOT = path.join(__dirname, '..');
const load = () => import(pathToFileURL(path.join(ROOT, 'scripts/social-bot.mjs')).href);
const src = fs.readFileSync(path.join(ROOT, 'scripts/social-bot.mjs'), 'utf8');

test('١) السعر في الإعلان هو السعر الذي يخصمه الخادم فعلًا', async () => {
  const m = await load();
  const p = require('../api/_lib/create-checkout-session.js').priceFor('basic', 'aed');
  assert.equal(p.currency, 'aed');
  assert.equal(m.PRICE_AED * 100, p.amount);
});

test('٢) كلّ نصّ: أوّل سطر سؤال لصاحب الحاجة، ثمّ النتيجة، ثمّ دعوة واحدة وسعر — بلا رقم حلقة ولا «ببلاش»', async () => {
  const m = await load();
  const caps = [
    m.buildCaption({ name: 'مقهى «رذاذ»', tags: [] }, 40),
    m.buildVideoCaption({ key: 'pixarsketch', cardTitle: 'اسكتش', scene: 'أم راشد تنشر الغسيل', tags: [] }, 84),
    m.buildStylesCaption({}, { items: [{ label: 'جيبلي' }, { label: 'ليغو' }, { label: 'أنمي' }], avg: 12 }),
  ];
  for (const c of caps) {
    assert.match(c.ig.split('\n')[0], /؟/); assert.equal(c.head, c.ig.split('\n')[0]);
    for (const k of ['ig', 'fb', 'x', 'threads']) {
      assert.doesNotMatch(c[k], /ببلاش|مجّان|الحلقة|تابعنا/, k);
      assert.equal((c[k].match(/👈/g) || []).length, 1, k + ': دعوة واحدة');
    }
    assert.ok(c.ig.includes(m.PRICE_LINE) && c.fb.includes(m.PRICE_LINE));
  }
  assert.match(caps[0].ig, /^عندك مقهى وما عندك موقع؟/);
});

test('٣) نوع المشروع من اسم الفكرة، وما لا يُعرف = «مشروع»؛ و«عندك مدرّس؟» لا تُكتب', async () => {
  const { audienceOf } = await load();
  assert.equal(audienceOf('مطعم «شاورما الريم»'), 'مطعم');
  for (const n of ['أجواء شتوية', '', null, '«رذاذ»', 'موقع «س»', 'متجر عطور وبخور فاخر «ص»']) assert.equal(audienceOf(n), 'مشروع', String(n));
  for (const n of ['مدرّس «رياضيات سهلة»', 'سياحة «رحلات»', 'مصوّر «عدسة خالد»', 'دعوة زواج']) assert.equal(audienceOf(n), 'مشروع', n);
  assert.equal(audienceOf('محل ورد «وردة»'), 'محل ورد');
  assert.equal(audienceOf('فود ترك «كرك وبس»'), 'فود ترك');
});

test('٤) الفيديو يبدأ بالنتيجة والسؤال ظاهر من أوّل إطار، والمدّة كما كانت', async () => {
  const { coldOpen, timeline } = await load();
  assert.equal(coldOpen(6.5), 2);
  assert.ok(coldOpen(3) < 1.1, 'مقطع قصير لا تأكله الافتتاحيّة');
  const tl = timeline({ a0: 0, send: 5 }, 6000);
  assert.ok(tl.total >= 15 && tl.total <= 30);
  assert.equal((src.match(/if \(t < tO\) \{/g) || []).length, 2, 'الموقع والفيديو');
  assert.match(src, /if \(t < tO\) \{\n\s+s\.site = siteURL;[^\n]*s\.hook = 1/);
  assert.match(src, /if \(t < tO\) \{\n\s+s\.bg = pathToFileURL\(path\.join\(cdir[^\n]*s\.hook = 1/);
  assert.match(src, /y\.p = 0\.5 \* \(1 - ease/, 'الأنماط: قبل/بعد');
});

test('٥) الشاشة الأخيرة: السعر بدل «ببلاش» ولا رقم حلقة', async () => {
  const { studioHTML, PRICE_LINE } = await load();
  const html = studioHTML({ name: 'مقهى «رذاذ»' }, 40);
  assert.match(html, /عندك مقهى؟/); assert.ok(html.includes(PRICE_LINE));
  assert.doesNotMatch(html, /ببلاش|الحلقة/);
});
