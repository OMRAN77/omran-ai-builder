// tests/chat-two-images.test.cjs — v-two-images (المالك ١٤ ديسمبر «شوفلي المشكله»: ملصق «باغيرا» معدّل، ثمّ «خوز الإطار… وحطّلي الباركود
// بدل كرتون العربي»، ثمّ أرفق الباركود ثمّ الملصق ثمّ الباركود — وفي كلّ دور يقول المزوّد «أرسل الثاني»).
// الجذر: (١) الصورة الجديدة تكتب فوق lastEditedImage والخادم يُسقط صور الأدوار السابقة، فلا يرى النموذج إلّا واحدة؛
// (٢) edit_image تعدّل صورة واحدة ولا شيء يضع صورة فوق أخرى؛ (٣) نموذج الصور يعيد رسم الباركود فلا يُمسح.
// القرار: السابقة تُرسل مع الجديدة (previous.png)، وedit_image تقبل base:"previous" وpaste {x,y,w} يلصق الأخرى بالبكسل في المتصفّح.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

async function chromium() {
  for (const m of ['playwright', 'playwright-core']) {
    try { const c = require(m).chromium; for (const exe of [undefined, '/opt/pw-browsers/chromium']) { try { return await c.launch(exe ? { executablePath: exe } : {}); } catch (e) { /* التالي */ } } } catch (e) { /* غير مثبّت */ }
  }
  return null;
}

test('١. مخطّط edit_image على الخادم: base (attached|previous) وpaste {x,y,w}، والتعليمة اختياريّة', () => {
  process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'two-images-test-secret';
  const { TOOLS } = require(path.join(root, 'api/_lib/chat.js')).__imgAsk;
  const t = TOOLS.find((x) => x.name === 'edit_image');
  const p = t.input_schema.properties;
  assert.deepEqual(p.base.enum, ['attached', 'previous']);
  assert.deepEqual(p.paste.required, ['x', 'y', 'w']);
  assert.deepEqual(t.input_schema.required, []);
});

test('٢. omranRecentImageTurn: صورة في آخر ست رسائل (مرفق، __IMG_n__، رابط /i/) — لا صورة الذاكرة ولا القديمة البعيدة', () => {
  const src = read('js/app-09-attach.js');
  const fn = src.slice(src.indexOf('function omranRecentImageTurn('), src.indexOf('const OMRAN_PREV_IMG_NOTE'));
  const ctx = { __swallow() {} };
  vm.createContext(ctx); vm.runInContext(fn + ';this.f = omranRecentImageTurn;', ctx);
  const txt = (role, content) => ({ role, content });
  assert.equal(ctx.f([txt('user', 'عدّل'), txt('assistant', 'تمّ\n__IMG_1__')], 6), true);
  assert.equal(ctx.f([txt('assistant', '[افتح الصورة المعدّلة]( /i/6a44a5fa91a96890.jpg)')], 6), true);
  assert.equal(ctx.f([{ role: 'user', content: '', attachments: [{ isImage: true }] }], 6), true);
  assert.equal(ctx.f([{ role: 'user', content: '', attachments: [{ isImage: true, _fromMemory: true }] }], 6), false);
  const old = [txt('assistant', '__IMG_1__')].concat(Array.from({ length: 6 }, (_, i) => txt(i % 2 ? 'assistant' : 'user', 'نصّ')));
  assert.equal(ctx.f(old, 6), false);
});

test('٣. السابقة تُلتقط قبل الكتابة فوقها وتُرسل أوّلًا في دور المحادثة وحده، والملاحظة إن بقيت بعد الميزانيّة؛ وapp-18 يمرّر صور الدور', async () => {
  const s = read('js/app-09-attach.js');
  const fn = s.slice(s.indexOf('function omranRecentImageTurn('), s.indexOf('function omranPrevTurnHadImage('));
  const budgetFn = s.slice(s.indexOf('async function omranApplyChatImgBudget('), s.indexOf('/* 🔤 v-text-swap'));
  const ctx = { __swallow() {}, dropAll: false, Blob };
  ctx.omranChatImgBudget = async (imgs) => (ctx.dropAll ? { images: [], dropped: 0 } : { images: imgs.slice(), dropped: 0 });
  vm.createContext(ctx); vm.runInContext(fn + budgetFn + ';this.prev = omranPrevImageForChat; this.turnImgs = async (turn, imgs, turns, prev) => omranApplyChatImgBudget(turn, omranPrevFirst(imgs, prev), turns);', ctx);
  const recent = [{ role: 'assistant', content: 'تمّ\n__IMG_1__' }];
  const cur = { lastEditedImage: { b64: 'UE9TVEVS', mime: 'image/png' }, messages: recent };
  const qr = { isImage: true, dataUrl: 'data:image/png;base64,UVI=', mime: 'image/png' };
  const p = ctx.prev(cur, [qr]);
  assert.equal(p.dataUrl, 'data:image/png;base64,UE9TVEVS'); assert.equal(p.previous, true); assert.equal(p.name, 'previous.png');
  assert.equal(ctx.prev(cur, [qr, Object.assign({}, qr, { dataUrl: 'data:image/png;base64,Mg==' })]), null, 'صورتان مرفقتان = كما كان');
  assert.equal(ctx.prev(cur, [{ isImage: true, dataUrl: 'data:image/png;base64,UE9TVEVS' }]), null, 'الصورة نفسها لا تُكرَّر');
  assert.equal(ctx.prev({ lastEditedImage: cur.lastEditedImage, messages: [] }, [qr]), null, 'صورة قديمة بعيدة لا تُعاد');
  assert.equal(ctx.prev({ messages: recent }, [qr]), null);
  const turn = { role: 'user', content: '' }; const imgs = [{ dataUrl: qr.dataUrl }];
  await ctx.turnImgs(turn, imgs, [], p);
  assert.equal(turn.images.length, 2); assert.equal(turn.images[0].previous, true); assert.equal(turn.images[1].dataUrl, qr.dataUrl, 'المرفقة الأخيرة');
  assert.match(turn.content, /previous\.png/);
  ctx.dropAll = true; const t2 = { role: 'user', content: 'x' }; await ctx.turnImgs(t2, [{ dataUrl: qr.dataUrl }], [], p);
  assert.equal(t2.content, 'x', 'أسقطتها الميزانيّة = بلا ملاحظة');
  ctx.dropAll = false; const t3 = { role: 'user', content: 'y' }; await ctx.turnImgs(t3, [{ dataUrl: qr.dataUrl }], [], null);
  assert.equal(t3.images.length, 1); assert.equal(t3.content, 'y', 'بلا سابقة = كما كان');
  // السلك: الالتقاط عند تعريف المرفقات (قبل أيّ كتابة فوق lastEditedImage)، والإرسال في دور المحادثة وحده
  const decl = s.indexOf('const __prevForChat = omranPrevImageForChat(cur, imageAttachments)');
  assert.ok(decl > 0 && decl < s.indexOf("cur.lastEditedImage = { b64: (__srcImg.dataUrl || '').split(',')[1] || ''"));
  assert.match(s, /fromMemory: !!a\._fromMemory \}; \}\) : \[\]\); omranPrevFirst\(__turnImgs, __lastM === __nextUserMessage \? __prevForChat : null\);/);
  assert.ok(s.indexOf('omranPrevFirst(__turnImgs') < s.indexOf('await omranApplyChatImgBudget(__lastTurn, __turnImgs, __turns); // v-chat-img-budget'), 'السابقة قبل الميزانيّة');
  assert.equal((s.match(/__prevForChat/g) || []).length, 2, 'لا استعمال في مسارات التعديل المحلّيّة');
  const t = read('js/app-18-chat-tools.js');
  assert.match(t, /previous: !!g\.previous/);
  assert.match(t, /refs: __refs/);
});

const PAGE = '<!doctype html><html><body></body></html>';
// الأساس ٤٠٠×٦٠٠ لونان (أعلى/أسفل)، والباركود ٥٠×٥٠ رقعة شطرنج بخلايا ٥ بكسل، والناتج المعدّل «محرّك» أخضر بالمقاس نفسه.
const SETUP = `(() => {
  const mk = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); paint(x, w, h); return c.toDataURL('image/png'); };
  window.BASE = mk(400, 600, (x, w, h) => { x.fillStyle = '#c03030'; x.fillRect(0, 0, w, h / 2); x.fillStyle = '#3040c0'; x.fillRect(0, h / 2, w, h / 2); });
  window.QR = mk(50, 50, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 50, 50); x.fillStyle = '#000'; for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2 && !(i === 9 && j === 0)) x.fillRect(i * 5, j * 5, 5, 5); });
  window.EDITED = mk(400, 600, (x, w, h) => { x.fillStyle = '#20a040'; x.fillRect(0, 0, w, h); });
  window.calls = [];
  window.fetch = async (url, init) => { const b = JSON.parse(init.body); window.calls.push({ url, src: b.editImageBase64 }); return { ok: true, status: 200, json: async () => ({ imageBase64: window.EDITED.split(',')[1], mimeType: 'image/png', engine: 'test', verdict: 'done' }) }; };
  window.pixels = (url) => new Promise((res) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); res({ w: im.width, h: im.height, d: Array.from(x.getImageData(0, 0, im.width, im.height).data) }); }; im.onerror = () => res({ w: 0, h: 0, d: [] }); if (!url) { res({ w: 0, h: 0, d: [] }); return; } im.src = url; });
  window.rc = (prev) => { const imgs = {}; const refs = (prev ? [{ dataUrl: window.BASE, mime: 'image/png', previous: true }] : []).concat([{ dataUrl: window.QR, mime: 'image/png', previous: false }]); return { imgs, refs, ref: { dataUrl: window.QR, mime: 'image/png' }, chat: { messages: [] }, userText: 'حط الباركود بدل كرتون بالعربي' }; };
})();`;

test('٤. في Chromium: اللصق بالبكسل على السابقة — بلا نداء مدفوع للّصق وحده، ومع تعليمة يُعدَّل الأساس السابق لا الباركود ثمّ يُلصق', async (t) => {
  const browser = await chromium();
  if (!browser) { t.skip('Chromium غير متاح هنا'); return; }
  try {
    const page = await browser.newPage();
    await page.setContent(PAGE);
    await page.addScriptTag({ content: read('js/app-00-swallow.js') });
    await page.addScriptTag({ content: read('js/app-17-agent-tools.js') });
    await page.evaluate(SETUP);

    // أ) لصق وحده: x=0.5 y=0.85 w=0.25 ⇒ ١٠٠×١٠٠ في (١٥٠، ٤٦٠) — تكبير ٢× بلا تنعيم
    const a = await page.evaluate(async () => {
      const rc = window.rc(true);
      const out = await window.omranAgentTools.run('edit_image', { base: 'previous', paste: { x: 0.5, y: 0.85, w: 0.25 } }, rc);
      const tok = Object.keys(rc.imgs)[0];
      const R = await window.pixels(rc.imgs[tok]); const Q = await window.pixels(window.QR); const B = await window.pixels(window.BASE);
      let bad = 0, outside = 0;
      for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
        const i = (y * R.w + x) * 4;
        const inBox = x >= 150 && x < 250 && y >= 460 && y < 560;
        const j = inBox ? (Math.floor((y - 460) / 2) * Q.w + Math.floor((x - 150) / 2)) * 4 : i;
        const S = inBox ? Q.d : B.d;
        for (let k = 0; k < 3; k++) if (R.d[i + k] !== S[j + k]) { if (inBox) bad++; else outside++; break; }
      }
      return { out, calls: window.calls.length, w: R.w, h: R.h, bad, outside, last: rc.chat.lastEditedImage && rc.chat.lastEditedImage.mime };
    });
    assert.equal(a.calls, 0, 'اللصق وحده بلا نداء محرّك');
    assert.equal(a.w, 400); assert.equal(a.h, 600);
    assert.equal(a.bad, 0, 'كلّ بكسل في المستطيل هو بكسل الباركود نفسه');
    assert.equal(a.outside, 0, 'خارج المستطيل الأساس كما هو');
    assert.match(a.out, /^✅/); assert.match(a.out, /x=150 y=460 بعرض 100 وارتفاع 100 من 400×600/);
    assert.equal(a.last, 'image/png', 'الناتج آخر صورة في السلسلة');

    // ب) تعليمة + لصق: المحرّك يستلم السابقة (لا الباركود)، واللصق على ناتجه؛ وحافّة: مركز قرب الحدّ يُحصر داخل الصورة
    const b = await page.evaluate(async () => {
      window.calls = [];
      const rc = window.rc(true);
      const out = await window.omranAgentTools.run('edit_image', { base: 'previous', instruction: 'remove the gold frames', paste: { x: 0.99, y: 0.99, w: 0.25 } }, rc);
      const R = await window.pixels(rc.imgs[Object.keys(rc.imgs)[0]]);
      const at = (x, y) => R.d.slice((y * R.w + x) * 4, (y * R.w + x) * 4 + 3).join(',');
      return { out, n: window.calls.length, srcIsBase: window.calls[0].src === window.BASE.split(',')[1], green: at(10, 10), qrCorner: at(399, 599), qrStart: at(300, 500) };
    });
    assert.equal(b.n, 1); assert.equal(b.srcIsBase, true, 'المحرّك يعدّل السابقة لا الباركود');
    assert.equal(b.green, '32,160,64', 'الأساس ناتج المحرّك');
    assert.equal(b.qrStart, '255,255,255', 'المستطيل محصور: يبدأ عند (٣٠٠، ٥٠٠)');
    assert.match(b.out, /x=300 y=500/);

    // ج) previous بلا صورة سابقة = رفض بلا نداء؛ ولصق بلا صورة ثانية = رفض بلا نداء؛ وبلا base/paste كما كان (المرفقة للمحرّك)
    const c = await page.evaluate(async () => {
      window.calls = [];
      const r1 = await window.omranAgentTools.run('edit_image', { base: 'previous', instruction: 'x' }, window.rc(false));
      const r2 = await window.omranAgentTools.run('edit_image', { paste: { x: 0.5, y: 0.5, w: 0.2 } }, window.rc(false));
      const n0 = window.calls.length;
      const r3 = await window.omranAgentTools.run('edit_image', { instruction: 'make it 3D' }, window.rc(true));
      return { r1, r2, n0, n1: window.calls.length, srcIsQr: window.calls[0] && window.calls[0].src === window.QR.split(',')[1], r3 };
    });
    assert.match(c.r1, /لا توجد صورة سابقة/); assert.match(c.r2, /لا توجد صورة ثانية/);
    assert.equal(c.n0, 0, 'الرفض قبل أيّ نداء مدفوع');
    assert.equal(c.n1, 1); assert.equal(c.srcIsQr, true, 'بلا base: المرفقة كما كان');
    assert.doesNotMatch(c.r3, /لُصقت/);
  } finally { await browser.close(); }
});
