// استوديو الصور الخاص بالمالك (om-images/): نموذج صور مفتوح الأوزان على كرت يملكه، بلا مزوّد.
// المالك (٢ ديسمبر ٢٠٢٦): «تبنيلي موضوع الصور خاصه لي انا مش من نانو وgpt… لاتدمج لين ماسوي 30 صوره».
// هنا: النوتبوك مبنيّ من studio.py نفسه وخلاياه سليمة، لا مفتاح ولا مزوّد فيه، والصفحة لا تسمّي نموذجًا،
// ومنطق الاستوديو (التوليد، العدّاد، الملفّ المجمَّع) يعمل بالبديل المرسوم بلا كرت — إن وُجد Python وPillow.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const DIR = path.join(__dirname, '..', 'om-images');
const studio = fs.readFileSync(path.join(DIR, 'studio.py'), 'utf8');
const nb = JSON.parse(fs.readFileSync(path.join(DIR, 'om-images.ipynb'), 'utf8'));
const cells = nb.cells.map((c) => ({ type: c.cell_type, src: c.source.join('') }));

function python(mods) {
  for (const cmd of ['python3', 'python']) {
    const r = spawnSync(cmd, ['-c', 'import ' + mods.join(', ')], { encoding: 'utf8' });
    if (r.status === 0) return cmd;
  }
  return null;
}

test('النوتبوك مبنيّ من studio.py الحاليّ (شغّل: node om-images/build-notebook.mjs)', () => {
  const r = spawnSync(process.execPath, [path.join(DIR, 'build-notebook.mjs'), '--check'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, 'النوتبوك قديم: ' + r.stdout + r.stderr);
  const written = cells.find((c) => c.src.startsWith('%%writefile studio.py\n'));
  assert.ok(written, 'خليّة تكتب studio.py');
  assert.strictEqual(written.src.slice('%%writefile studio.py\n'.length), studio.replace(/\r\n/g, '\n').replace(/\n+$/, ''));
});

test('النوتبوك: كرت مجّانيّ وإنترنت، يثبّت المكتبات ثمّ يشغّل الاستوديو، ولا مفتاح فيه', () => {
  assert.deepStrictEqual(nb.metadata.kaggle, { accelerator: 'nvidiaTeslaT4', isInternetEnabled: true, isGpuEnabled: true });
  const code = cells.filter((c) => c.type === 'code').map((c) => c.src);
  assert.strictEqual(code.length, 3);
  assert.match(code[0], /pip.*diffusers==0\.41\.0/s, 'نسخة المكتبة مثبّتة (نسخة المعاينة الرسميّة للنموذج)');
  assert.match(code[0], /nvidia-smi/);
  // تشغيل المالك (٢ ديسمبر): «cannot import name 'FqnToConfig' from 'torchao.quantization'» — نسخة قديمة على الجهاز المجّانيّ
  // من مكتبة اختياريّة تستوردها مكتبة الرسم متى وجدتها. تُزال في خليّة التثبيت، قبل أيّ استيراد للاستوديو.
  assert.match(code[0], /'pip', 'uninstall', '-y', '-q', 'torchao'\]/, 'المكتبة الاختياريّة القديمة تُزال');
  assert.doesNotMatch(code[0], /import (diffusers|studio)/, 'لا استيراد لمكتبة الرسم قبل الإزالة: حكمها على وجود المكتبة يُحسب مرّة عند أوّل استيراد');
  assert.match(code[2], /import studio\s+studio\.launch\(\)/);
  const all = JSON.stringify(nb) + studio;
  assert.doesNotMatch(all, /hf_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{20,}/, 'لا مفتاح');
  assert.doesNotMatch(studio, /api\.openai\.com|generativelanguage\.googleapis\.com|fal\.run|replicate\.com/, 'لا مزوّد: النموذج يشتغل على الكرت نفسه');
});

test('النموذج مفتوح الأوزان برخصة حرّة، بإعداداته الرسميّة، والصفحة لا تسمّي نموذجًا ولا مزوّدًا', () => {
  assert.match(studio, /MODEL = 'black-forest-labs\/FLUX\.2-klein-4B'/);
  assert.match(studio, /STEPS, GUIDANCE = 4, 1\.0/);
  assert.match(studio, /GOAL = 30\b/);
  assert.match(studio, /enable_model_cpu_offload\(\)/, 'جزء واحد على الكرت في المرّة: يسع كرت ١٦ جيجا');
  // النصوص التي يراها المالك: كلّ سلسلة عربيّة في الملفّ
  const shown = [...studio.matchAll(/'([^'\n]*[؀-ۿ][^'\n]*)'/g)].map((m) => m[1]).join('\n');
  assert.ok(shown.includes('استوديو الصور الخاص') && shown.includes('ولّد'));
  assert.doesNotMatch(shown, /flux|klein|gemini|nano|gpt|openai|google|black.?forest|hugging/i);
});

test('الدقّة: الأصليّة حيث يدعمها الكرت وإلّا نصف الدقّة بمفكّك كامل، والرابط لا يظهر قبل صورتين تجريبيّتين حقيقيّتين', () => {
  assert.match(studio, /return \('bfloat16', 'float16'\) if native else \('float16', 'bfloat16'\)/, 'كرت T4 يحاكي bfloat16 ببطء: نصف الدقّة أوّلًا هناك');
  assert.match(studio, /if mode == 'float16':\s+pipe\.vae\.to\(torch\.float32\)/, 'المفكّك بدقّة كاملة: نصف الدقّة فيه يُخرج إطارًا أسود');
  assert.match(studio, /output_type='latent'[\s\S]{0,200}pipe\.vae\.decode\(latents\.to\(pipe\.vae\.dtype\)/, 'المسار لا يحوّل الدقّة قبل التفكيك: نحوّلها نحن');
  const st = studio.slice(studio.indexOf('def self_test('), studio.indexOf('def load('));
  assert.match(st, /empty frame from text/);
  assert.match(st, /image=\[first\]/, 'التجربة تمرّ بمسار الصورة المرجعيّة أيضًا، لا بالنصّ وحده');
  assert.match(studio, /self_test\(pipe, mode\)\s+_pipe, _mode = pipe, mode/);
  const launch = studio.slice(studio.indexOf('def launch('));
  assert.ok(launch.indexOf('load()') > 0 && launch.indexOf('load()') < launch.indexOf('demo.launch('), 'التحميل والتجربة قبل الرابط');
  assert.match(launch, /while block:\s+time\.sleep\(600\)/, 'الخليّة تبقى شغّالة فلا تُغلق الجلسة المجّانيّة');
});

test('منطق الاستوديو بالبديل المرسوم: التوليد والمقاسات والمراجع والعدّاد والملفّ المجمَّع', (t) => {
  const py = python(['PIL']);
  if (!py) { t.skip('يحتاج Python مع Pillow'); return; }
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'om-images-'));
  const script = [
    'import json, sys, zipfile',
    'sys.path.insert(0, sys.argv[1])',
    'import studio',
    'from PIL import Image',
    'r = {}',
    'try:',
    "    studio.generate('  ', None, 'مربّع', 1)",
    'except ValueError as e:',
    "    r['empty'] = str(e)",
    "a = studio.generate('a falcon', None, 'مربّع', 1)",
    "ref = studio.OUT / 'ref-src.jpg'",
    "Image.new('RGB', (64, 64), (200, 10, 10)).save(ref)",
    "b = studio.generate('same two characters in a majlis', [(str(ref), None)] * 6, 'طولي (جوال)', 9)",
    "r['first'] = [Image.open(p).size for p in a]",
    "r['second'] = [Image.open(p).size for p in b]",
    "r['names'] = [p.name for p in studio.made()]",
    "r['counter'] = studio.counter()",
    "r['zip'] = sorted(zipfile.ZipFile(studio.bundle()).namelist())",
    "r['empty_frame'] = [studio.looks_empty(Image.new('RGB', (64, 64), (0, 0, 0))), studio.looks_empty(Image.new('RGB', (64, 64), (90, 90, 90))), studio.looks_empty(Image.open(a[0]))]",
    'print(json.dumps(r, ensure_ascii=False))',
  ].join('\n');
  const r = spawnSync(py, ['-X', 'utf8', '-c', script, DIR], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1', OM_IMAGES_OUT: out, PYTHONIOENCODING: 'utf-8' } });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const got = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.match(got.empty, /اكتب وصف الصورة/);
  assert.deepStrictEqual(got.first, [[1024, 1024]]);
  assert.deepStrictEqual(got.second, [[768, 1344], [768, 1344], [768, 1344], [768, 1344]], 'أكثر من ٤ في الطلب = ٤');
  assert.strictEqual(got.names.length, 5);
  assert.ok(got.names.every((n, i) => n.startsWith('om-00' + (i + 1) + '-')), 'مرقّمة بترتيب صنعها: ' + got.names);
  assert.match(got.counter, /\*\*5\*\* صورة من 30/);
  assert.deepStrictEqual(got.zip, got.names);
  assert.deepStrictEqual(got.empty_frame, [true, true, false], 'إطار أسود أو مسطّح = فشل، والصورة الحقيقيّة تمرّ');
});
