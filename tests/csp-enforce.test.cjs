'use strict';
/* v-csp-enforce — ٨ ديسمبر: بعد أسبوع المراقبة (v-csp-watch) أُزيل 'unsafe-eval' من سياسة التطبيق. السجلّ لا يكفي دليلًا: مكتبة HEIC
   (صور آيفون/هواوي) تعمل في عامل blob، ومخالفات العامل لا تصل مستمع الصفحة — فكان التحويل سيتعلّق صامتًا. فُحصت كلّ مكتبة يحمّلها
   التطبيق في Chromium بالترويسة نفسها، ورُقّعت heic2any (ثلاثة مواضع new Function من Emscripten/embind ← دوالّ مكافئة بلا eval).
   يحرس: ١) لا eval في heic2any ووسمها مرفوع؛ ٢) Chromium بترويسة vercel.json: كلّ مكتبات js/vendor تعمل وheic2any يكمل (لا يتعلّق). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const zlib = require('node:zlib');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const V = JSON.parse(read('vercel.json'));
const CSP = V.headers.find((r) => r.source === '/((?!sandbox\\.html$).*)').headers.find((h) => h.key === 'Content-Security-Policy').value.replace(/;?\s*upgrade-insecure-requests/, '');

test('١. heic2any بلا eval (رقعة embind)، ووسم تحميلها مرفوع لكسر التخزين', () => {
  const h = read('js/vendor/heic2any.min.js');
  assert.ok(!/new Function\(|\bHe\(Function,|[^.\w$]eval\(/.test(h), 'لا eval في المكتبة');
  assert.ok(h.includes('function(){return e.apply(this,arguments)}'), 'createNamedFunction');
  assert.ok(h.includes('return A.apply(null,a)}'), 'makeDynCaller');
  assert.ok(h.includes('var rv=i.apply(null,[f].concat(w));'), 'craftInvokerFunction');
  const tag = read('js/app-05-ui.js').match(/'\/js\/vendor\/heic2any\.min\.js\?v(?:=)(\d+)'/);
  assert.ok(tag && Number(tag[1]) >= 2, 'الوسم بعد الرقعة');
  assert.ok(!CSP.includes("'unsafe-eval'"));
});

/* ملفّ docx صغير مخزَّن (بلا ضغط) يُبنى هنا — لا ملفّ ثنائيّ في المستودع */
function docx(text) {
  const files = {
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>' + text + '</w:t></w:r></w:p></w:body></w:document>',
  };
  const parts = [], central = []; let off = 0;
  for (const [name, body] of Object.entries(files)) {
    const n = Buffer.from(name), d = Buffer.from(body), crc = zlib.crc32(d);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(d.length, 18); lh.writeUInt32LE(d.length, 22); lh.writeUInt16LE(n.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(d.length, 20); ch.writeUInt32LE(d.length, 24); ch.writeUInt16LE(n.length, 28); ch.writeUInt32LE(off, 42);
    parts.push(lh, n, d); central.push(ch, n); off += 30 + n.length + d.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, end]);
}

async function chromium() {
  for (const m of ['playwright', 'playwright-core']) {
    try { const c = require(m).chromium; for (const exe of [undefined, '/opt/pw-browsers/chromium']) { try { return await c.launch(exe ? { executablePath: exe } : {}); } catch (e) { /* التالي */ } } } catch (e) { /* غير مثبّت */ }
  }
  return null;
}

test('٢. Chromium بترويسة vercel.json: مكتبات js/vendor كلّها تعمل بلا eval، وheic2any يكمل ولا يتعلّق', async (t) => {
  const browser = await chromium();
  if (!browser) { t.skip('Chromium غير متاح هنا'); return; }
  /* الفحص في سكربت الصفحة: page.evaluate يتجاوز CSP في eval (فخّ v-no-eval-check) */
  const probe = `
function load(u){return new Promise((r,j)=>{const s=document.createElement('script');s.src=u;s.onload=r;s.onerror=()=>j(new Error('load '+u));document.head.appendChild(s);});}
function to(p,ms){return Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('HUNG')),ms))]);}
async function step(n,f){try{return [n,'OK',String(await to(f(),15000))];}catch(e){return [n,'FAIL',String(e&&e.message||e).slice(0,160)];}}
window.R=(async()=>{const o=[];
o.push(await step('eval',async()=>{try{new Function('return 1');return 'allowed';}catch(e){return e.name;}}));
o.push(await step('exceljs',async()=>{await load('/js/vendor/exceljs.min.js');const wb=new ExcelJS.Workbook();wb.addWorksheet('a').addRow(['س',1]);const b=await wb.xlsx.writeBuffer();const w2=new ExcelJS.Workbook();await w2.xlsx.load(b);return w2.getWorksheet('a').getCell('A1').value;}));
o.push(await step('pptxgen',async()=>{await load('/js/vendor/pptxgen.bundle.js');const p=new PptxGenJS();p.addSlide().addText('س',{x:1,y:1});return (await p.write({outputType:'arraybuffer'})).byteLength>1000;}));
o.push(await step('mammoth',async()=>{await load('/js/vendor/mammoth.browser.min.js');const ab=await (await fetch('/t.docx')).arrayBuffer();return (await mammoth.convertToHtml({arrayBuffer:ab})).value;}));
o.push(await step('jspdf',async()=>{await load('/js/vendor/jspdf.umd.min.js');const d=new jspdf.jsPDF();d.text('x',10,10);return d.output('arraybuffer').byteLength>500;}));
o.push(await step('html-to-image',async()=>{await load('/js/vendor/html-to-image.js');const el=document.createElement('div');el.textContent='x';el.style.cssText='width:30px;height:20px;background:#fff';document.body.appendChild(el);return (await htmlToImage.toPng(el)).startsWith('data:image/png');}));
o.push(await step('heic2any',async()=>{await load('/js/vendor/heic2any.min.js');try{await heic2any({blob:new Blob([new Uint8Array(64)]),toType:'image/jpeg'});return 'converted?';}catch(e){return String(e&&(e.message||e)).slice(0,60);}}));
window.__done=o;})();`;
  const srv = http.createServer((req, res) => {
    const p = new URL(req.url, 'http://x').pathname;
    if (p === '/p.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(probe); }
    if (p === '/t.docx') { res.writeHead(200); return res.end(docx('مرحبا hello')); }
    if (p.startsWith('/js/vendor/')) { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' }); return res.end(fs.readFileSync(path.join(root, p))); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': CSP });
    res.end('<!doctype html><meta charset="utf-8"><script src="/p.js"></script>');
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:' + srv.address().port + '/');
    let r = null;
    for (let i = 0; i < 120 && !r; i++) { r = await page.evaluate(() => window.__done || null); if (!r) await new Promise((x) => setTimeout(x, 250)); }
    assert.ok(r, 'لم ينتهِ الفحص');
    const m = Object.fromEntries(r.map(([n, s, v]) => [n, s + ' ' + v]));
    assert.equal(m.eval, 'OK EvalError', 'السياسة تمنع eval فعلًا');
    assert.equal(m.exceljs, 'OK س');
    assert.equal(m.pptxgen, 'OK true');
    assert.equal(m.mammoth, 'OK <p>مرحبا hello</p>');
    assert.equal(m.jspdf, 'OK true');
    assert.equal(m['html-to-image'], 'OK true');
    assert.match(m.heic2any, /^OK ERR_LIBHEIF/, 'المحوّل أقلع بلا eval ورفض غير HEIC (قبل الرقعة: HUNG)');
  } finally { await browser.close(); srv.close(); }
});
