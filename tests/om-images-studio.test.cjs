// استوديو الصور الخاص بالمالك (om-images/): «مخرج» يكتب المشهد من فكرته القصيرة و«رسّام» يرسمه، الاثنان مفتوحا الأوزان
// على كرتين يشغّلهما هو، بلا مزوّد.
// المالك (٢ ديسمبر ٢٠٢٦): «تبنيلي موضوع الصور خاصه لي انا مش من نانو وgpt… لاتدمج لين ماسوي 30 صوره»، ثمّ على النسخة الأولى
// (رسّام ٤B يأخذ كلامه كما هو): «لا تستوي ضعيف الي اريده شي قوي هذا شغل عشؤائي».
// هنا: النوتبوك مبنيّ من studio.py نفسه وخلاياه سليمة، لا مفتاح ولا مزوّد فيه، والصفحة لا تسمّي نموذجًا، وترتيب التحميل
// والتجربة قبل الرابط، ومنطق الاستوديو (المشهد، التوليد، العدّاد، الملفّ المجمَّع) بالبديل المرسوم بلا كرت — إن وُجد Python وPillow.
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
const fn = (name) => studio.slice(studio.indexOf(`def ${name}(`), studio.indexOf('\ndef ', studio.indexOf(`def ${name}(`) + 1));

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

test('النوتبوك: كرتان وإنترنت، المكتبات بالنسخة الرسميّة الأولى للمخرج والرسّام، السرّ يُربط، ولا مفتاح فيه', () => {
  assert.deepStrictEqual(nb.metadata.kaggle, { accelerator: 'nvidiaTeslaT4', isInternetEnabled: true, isGpuEnabled: true });
  const code = cells.filter((c) => c.type === 'code').map((c) => c.src);
  assert.strictEqual(code.length, 3);
  assert.match(code[0], /pip.*diffusers==0\.43\.0/s, 'أوّل نسخة منشورة فيها الرسّام وخطوة المخرج');
  assert.match(code[0], /'bitsandbytes'/, 'المخرج بأربع بتات');
  assert.match(code[0], /len\(gpus\.splitlines\(\)\) >= 2/, 'كرتان: المخرج على واحد والرسّام على الآخر');
  assert.match(code[0], /get_secret\('HF_TOKEN'\)/, 'ملفّات الرسّام مقفلة برخصة: السرّ يفتحها');
  // تشغيل المالك (٢ ديسمبر): «cannot import name 'FqnToConfig' from 'torchao.quantization'» — نسخة قديمة على الجهاز المجّانيّ
  // من مكتبة اختياريّة تستوردها مكتبة الرسم متى وجدتها. تُزال في خليّة التثبيت، قبل أيّ استيراد للاستوديو.
  assert.match(code[0], /'pip', 'uninstall', '-y', '-q', 'torchao'\]/, 'المكتبة الاختياريّة القديمة تُزال');
  assert.doesNotMatch(code[0], /import (diffusers|studio|huggingface_hub)/, 'لا استيراد قبل الإزالة: حكمها على وجود المكتبة يُحسب مرّة عند أوّل استيراد');
  assert.match(code[2], /import studio\s+studio\.launch\(\)/);
  // الإصلاح يصل المالك بـ Run All في النوتبوك الذي جهّزه (السرّ والكرتان)، بلا رابط جديد: أحدث studio.py من الفرع بالبصمة،
  // ولا يحلّ محلّ النسخة المضمَّنة إلّا ملفّ يُترجَم سليمًا.
  assert.match(code[2], /api\.github\.com\/repos\/\{REPO\}\/commits\/\{BRANCH\}[\s\S]*raw\.githubusercontent\.com\/\{REPO\}\/\{sha\}\/om-images\/studio\.py/);
  assert.match(code[2], /BRANCH, REPO = 'claude\/om-images-studio', 'OMRAN77\/omran-ai-builder'/);
  assert.ok(code[2].indexOf("compile(code, 'studio.py', 'exec')") < code[2].indexOf("open('studio.py', 'w'"), 'يُترجَم قبل أن يُكتب');
  assert.ok(code[2].indexOf("open('studio.py', 'w'") < code[2].indexOf('import studio'), 'يُكتب قبل الاستيراد');
  assert.match(code[2], /except Exception as e:\s+print\('studio\.py: the copy in this notebook/, 'بلا شبكة: النسخة المضمَّنة');
  const intro = cells[0].src;
  assert.match(intro, /huggingface\.co\/black-forest-labs\/flux-3-image-klein\b/, 'رابط صفحة الرخصة ليضغط Agree');
  assert.match(intro, /HF_TOKEN/);
  const all = JSON.stringify(nb) + studio;
  assert.doesNotMatch(all, /hf_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{20,}/, 'لا مفتاح');
  assert.doesNotMatch(studio, /api\.openai\.com|generativelanguage\.googleapis\.com|fal\.run|replicate\.com|InferenceClient|OpenAI\(/,
    'لا مزوّد: المخرج والرسّام يشتغلان على الكرتين نفسيهما');
});

test('المخرج والرسّام: الأسماء والإعدادات الرسميّة، والصفحة لا تسمّي نموذجًا ولا مزوّدًا', () => {
  // ٣ ديسمبر: «الي اريد الصوره تطلع بي ثواني وليس دقائق» ثمّ «نموذج أخف مجاني» ثمّ «ابدأ»: الرسّام الأخفّ، مفتوح بلا زرّ رخصة
  assert.match(studio, /PAINTER = 'black-forest-labs\/FLUX\.2-klein-4B'/);
  assert.match(studio, /WRITER = 'black-forest-labs\/flux-3-image-klein-pup'/);
  assert.match(studio, /STEPS = 4\b/, 'إعداد الرسّام المقطَّر');
  assert.match(studio, /WRITER_TOKENS = 480\b/, 'المشهد لا يطول عمّا يقرؤه قارئ الرسّام (٥١٢)، فلا وقت يضيع على كلام لا يُقرأ');
  assert.match(studio, /GOAL = 30\b/);
  assert.match(fn('load_writer'), /load_in_4bit=True[\s\S]*device_map=\{'': f'cuda:\{device\}'\}/, 'المخرج بأربع بتات على كرته وحده، والكرت باسمه: رقم مجرّد يكسر خطوة النوى في المكتبة');
  assert.doesNotMatch(fn('load_writer'), /device_map='auto'|max_memory/, 'لا انسكاب إلى ذاكرة الجهاز: الرسّام يحتاجها');
  assert.match(fn('write_scene'), /from diffusers\.modular_pipelines\.flux3\.prompt_upsampler import prepare_references, upsample_prompt/,
    'دالّة صانعيه نفسها: تعليماتها وطريقة قراءتها للصور');
  assert.match(fn('assemble'), /Flux2KleinPipeline\.from_pretrained\(PAINTER, text_encoder=None/, 'قارئ النصّ خارج الخطّ: على كرت المخرج');
  assert.match(fn('assemble'), /transformer\.to\(f'cuda:\{device\}'\)\s+vae\.to\(f'cuda:\{device\}'\)/, 'شبكة الصورة والمفكّك ثابتان على كرتهما');
  assert.doesNotMatch(studio, /cpu_offload/, 'لا نقل بين الكرت وذاكرة الجهاز في كلّ صورة: كان نصف وقت الصورة');
  assert.match(fn('draw'), /output_type='latent'[\s\S]*vae\.decode\(latents\.to\(vae\.device, vae\.dtype\)/, 'المفكّك بدقّة كاملة يكمل من الكامن');
  assert.match(fn('draw'), /guidance_scale=GUIDANCE/);
  // Kaggle ٢ ديسمبر: الجهاز (٣١ جيجا) قُتل لحظة بدأ تحميل الرسّام في ذاكرته (قارئ ٩ جيجا + شبكة ١١ جيجا ومحمّلات المكتبات)
  assert.match(fn('load_reader'), /load_in_4bit=True[\s\S]*device_map=\{'': f'cuda:\{device\}'\}/, 'قارئ النصّ بأربع بتات على كرت المخرج، لا في ذاكرة الجهاز');
  assert.match(fn('load_painter'), /load_reader\(reader_device\)[\s\S]*lean_load\(Flux2Transformer2DModel/, 'القارئ إلى الكرت أوّلًا، ثمّ الشبكة قطعة قطعة');
  // Kaggle ٢ ديسمبر: «empty frame from text» بنصف الدقّة — أرقام القارئ تجاوزت حدّها فصار الإطار أسود
  assert.match(fn('load_reader'), /bnb_4bit_compute_dtype=torch\.float32[\s\S]*dtype=torch\.float32/, 'القارئ يحسب بدقّة كاملة أيًّا كانت دقّة الرسّام');
  assert.match(fn('read_scene'), /isfinite[\s\S]*clamp\(-65504, 65504\)/, 'القراءة تُفحص، وتُقصّ عند حدّ نصف الدقّة بدل أن تصير لا نهاية');
  assert.match(fn('self_test'), /empty frame from text \(the reader: \{read_note\(\)\}\)/, 'الإطار الفارغ يقول ما قرأه القارئ: يُعرف الجزء المذنب');
  assert.match(fn('self_test'), /first = draw\(pipe, scene, \*SIZES\['مربّع'\], 1\)/, 'تجربة التحميل بمقاس الصفحة الكامل: ٥١٢ مرّت ثمّ نفدت ذاكرة الكرت في أوّل صورة للمالك');
  assert.match(fn('read_scene'), /Flux2KleinPipeline\._get_qwen3_prompt_embeds\([\s\S]*max_sequence_length=READER_TOKENS, hidden_states_layers=READER_LAYERS/, 'قراءة صانعيه نفسها');
  assert.doesNotMatch(fn('load_painter'), /Flux2Transformer2DModel\.from_pretrained|Qwen3ForCausalLM\.from_pretrained\(PAINTER, subfolder='text_encoder', dtype=dtype\)/,
    'لا محمّل المكتبة للشبكة، ولا القارئ كاملًا في الذاكرة');
  assert.doesNotMatch(fn('read_tensors'), /safe_open|mmap|load_file/, 'قراءة عاديّة: لا ربط للملفّ كلّه');
  assert.match(fn('lean_load'), /set_module_tensor_to_device\(model, name, 'cpu', value=tensor, dtype=want\)/, 'الدقّة تُعطى: بدونها تحويل أوّل إلى float32 بضعف الحجم');
  assert.match(fn('draw'), /read_scene\(scene, pipe\._execution_device[\s\S]*prompt_embeds=embeds/, 'الرسّام يأخذ قراءة المشهد جاهزة');
  // النصوص التي يراها المالك: كلّ سلسلة عربيّة في الملفّ
  const shown = [...studio.matchAll(/'([^'\n]*[؀-ۿ][^'\n]*)'/g)].map((m) => m[1]).join('\n');
  assert.ok(shown.includes('استوديو الصور الخاص') && shown.includes('ولّد') && shown.includes('المخرج'));
  assert.doesNotMatch(shown, /flux|klein|gemini|nano|gpt|openai|google|black.?forest|hugging|qwen/i);
  assert.doesNotMatch(shown, /محرّكك أنت|ملكك/, 'لا يُسمّى نموذج غيره «ملكه» (قاعدة المالك: خاصّ = بلا طرف ثالث)');
});

test('الترتيب: الصلاحية أوّلًا، ثمّ المخرج بأوّل دقّة تكتب مشهدًا، ثمّ الرسّام بأوّل دقّة ترسم، والرابط بعد الكلّ', () => {
  assert.match(studio, /return \('bfloat16', 'float16'\) if native else \('float16', 'bfloat16'\)/, 'كرت T4 يحاكي bfloat16 ببطء: نصف الدقّة أوّلًا هناك');
  assert.match(fn('load_painter'), /AutoencoderKLFlux2\.from_pretrained\(PAINTER, subfolder='vae', torch_dtype=torch\.float32\)/, 'المفكّك بدقّة كاملة: نصف الدقّة فيه يُخرج إطارًا أسود');
  assert.match(fn('assemble'), /_keep_in_fp32_modules[\s\S]*module\.to\(torch\.float32\)/, 'ما يطلب صانعوه بقاءه بدقّة كاملة يبقى');
  const load = fn('load');
  const order = ['pick_cache()', 'previous_run()', 'check_access()', 'snapshot_download(WRITER)', 'load_writer(', 'write_scene(TEST_IDEA)',
    'looks_like_scene(scene)', 'snapshot_download(PAINTER', 'load_painter(mode, 0, cards - 1)', 'self_test(pipe, scene)'];
  order.reduce((at, step) => {
    const i = load.indexOf(step, at);
    assert.ok(i > at, `${step} بعد ما قبله في load()`);
    return i;
  }, -1);
  assert.match(load, /cards < 2/, 'كرتان أو رسالة واضحة');
  assert.match(fn('check_access'), /hf_hub_download\(PAINTER, 'vae\/config\.json'\)/, 'ملفّ صغير يكشف الرخصة قبل تنزيل ٤٠ جيجا');
  assert.match(studio, /TEST_IDEA = '[^']*[؀-ۿ]/, 'التجربة تسأل المخرج بالعربيّ كما يسأل المالك');
  const st = fn('self_test');
  assert.match(st, /empty frame from text/);
  assert.match(st, /write_scene\(TEST_EDIT, \[first\]\)[\s\S]*draw\(pipe, edit, 512, 512, 2, \[first\]\)/, 'التجربة تمرّ بمسار الصورة المرجعيّة مع المخرج');
  assert.match(fn('draw'), /except Exception:\s+rest\(\)\s+raise/, 'رسم فشل لا يترك الكرت ممتلئًا للطلب التالي');
  const launch = fn('launch');
  assert.ok(launch.indexOf('load()') > 0 && launch.indexOf('load()') < launch.indexOf('demo.launch('), 'التحميل والتجربة قبل الرابط');
  assert.match(launch, /while block:\s+time\.sleep\(600\)/, 'الخليّة تبقى شغّالة فلا تُغلق الجلسة المجّانيّة');
  assert.match(fn('pick_cache'), /OLD_MODEL_CACHE/, 'ملفّات الرسّام القديم (٢٠ جيجا) تُزال من جلسة شغّلته');
  assert.match(studio, /OLD_MODEL_CACHE = 'models--black-forest-labs--flux-3-image-klein'   #/, 'اسمه بالضبط: ملفّات المخرج (-pup) تبقى');
});

test('منطق الاستوديو بالبديل المرسوم: المشهد، المقاسات، المراجع، العدّاد، الملفّ المجمَّع، وفحص المشهد والإطار', (t) => {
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
    "r['zip_before'] = studio.made() == []",
    "a = studio.generate('صورة بين الماضي والحاضر', None, 'مربّع', 1)",
    "r['scene_square'] = studio.last_scene()",
    "ref = studio.OUT / 'ref-src.jpg'",
    "Image.new('RGB', (64, 64), (200, 10, 10)).save(ref)",
    "b = studio.generate('same two characters in a majlis', [(str(ref), None)] * 6, 'طولي (جوال)', 9)",
    "r['scene_refs'] = studio.last_scene()",
    "r['scene_tall'] = studio.write_scene('x', size=(768, 1344))",
    "r['first'] = [Image.open(p).size for p in a]",
    "r['second'] = [Image.open(p).size for p in b]",
    "r['names'] = [p.name for p in studio.made()]",
    "r['counter'] = studio.counter()",
    "r['zip'] = sorted(zipfile.ZipFile(studio.bundle()).namelist())",
    "r['empty_frame'] = [studio.looks_empty(Image.new('RGB', (64, 64), (0, 0, 0))), studio.looks_empty(Image.new('RGB', (64, 64), (90, 90, 90))), studio.looks_empty(Image.open(a[0]))]",
    "r['scene_check'] = [studio.looks_like_scene('Full-color outdoor photograph, ' + 'a wide creek at golden hour with an old house ' * 5), studio.looks_like_scene('صقر على يد رجل في الصحراء وقت الغروب ' * 5), studio.looks_like_scene('Sorry.')]",
    "r['canvas'] = [studio.canvas_line(1024, 1024), studio.canvas_line(768, 1344), studio.canvas_line(1344, 768)]",
    "r['shrink'] = [studio.shrink(Image.new('RGB', (2000, 1000)), 512 * 512).size, studio.shrink(Image.new('RGB', (320, 240)), 512 * 512).size]",
    "import os, time",
    "os.environ.pop('HF_HUB_DISABLE_XET', None)",
    "mi = studio.OUT.parent / 'meminfo'",
    "mi.write_text('MemTotal:       30000000 kB\\nMemFree: 1 kB\\nMemAvailable:   10000000 kB\\n')",
    "r['ram'] = [studio.ram_line(str(mi)), studio.ram_line(str(studio.OUT.parent / 'none'))]",
    "studio.STEPS_LOG = studio.OUT.parent / 'steps.log'",
    "studio.CRASH_LOG = studio.OUT.parent / 'crash.log'",
    "studio.STEPS_LOG.write_text('08:00:01 start\\n08:00:02 downloading the scene writer (19 GB)... | RAM 3 of 29 GB used\\n')",
    "studio.CRASH_LOG.write_text('Fatal Python error: Aborted\\n')",
    "lines, crash = studio.previous_run()",
    "r['previous'] = [len(lines), crash, studio.STEPS_LOG.read_text(), os.environ.get('HF_HUB_DISABLE_XET')]",
    "os.environ.pop('HF_HUB_DISABLE_XET', None)",
    "studio.STEPS_LOG.write_text('08:00:01 start\\n08:00:09 downloading the scene writer (19 GB): done in 50 s | RAM 3 of 29 GB used\\n08:00:10 loading the scene writer...\\n')",
    "studio.previous_run()",
    "r['previous'].append(os.environ.get('HF_HUB_DISABLE_XET'))",
    "with studio.watch('a long step', every=0.05):",
    "    time.sleep(0.3)",
    "steps = studio.STEPS_LOG.read_text(encoding='utf-8').splitlines()",
    "r['watch'] = ['a long step...' in steps[0], sum('  a long step:' in s for s in steps) >= 2, 'a long step: done in' in steps[-1]]",
    "studio.STEPS_LOG.write_text('x MODEL READY (float16)\\n')",
    "r['after_ready'] = len(studio.previous_run()[0])",
    "r['access'] = [studio.access_help(None, False) == studio.ACCESS_HELP, studio.access_help(401, True) == studio.ACCESS_HELP, studio.TOKEN_SCOPE_HELP in studio.access_help(403, True), studio.TOKEN_SCOPE_HELP in studio.access_help(403, False), "+
      "studio.access_help(403, True, 'Please enable access to public gated repositories in your fine-grained token settings', 'omran77') == studio.TOKEN_SCOPE_HELP, "+
      "studio.access_help(403, True, 'Your request to access model x is awaiting a review from the repo authors.') == studio.WAIT_HELP, "+
      "'\"omran77\"' in studio.access_help(403, True, 'Access to model x is restricted and you are not in the authorized list. Visit y to ask for access.', 'omran77'), "+
      "studio.hub_reason(Exception('403 Client Error. (Request ID: Root=1-abc)\\n\\nCannot access gated repo for url https://h/x.\\nAccess to model x is restricted and you are not in the authorized list.')).endswith('not in the authorized list.'), "+
      "'Request ID' not in studio.hub_reason(Exception('403 Client Error. (Request ID: Root=1-abc)\\nwhy'))]",
    'print(json.dumps(r, ensure_ascii=False))',
  ].join('\n');
  const r = spawnSync(py, ['-X', 'utf8', '-c', script, DIR], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1', OM_IMAGES_OUT: out, PYTHONIOENCODING: 'utf-8' } });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const got = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.match(got.empty, /اكتب فكرة الصورة/);
  assert.ok(got.zip_before);
  assert.match(got.scene_square, /^SCENE \(0 refs\): +صورة بين الماضي والحاضر\n\nمهم: بدون أي كتابة[^\n]*\. The image itself contains no text[^\n]*writing of any kind\.$/,
    'الفكرة تمرّ على المخرج أوّلًا مع «بدون كتابة» (الرسّام يقلب الحروف العربيّة)، والمشهد يختم بها، والمربّع بلا سطر مقاس');
  assert.match(got.scene_refs, /^SCENE \(4 refs\)/, 'المخرج يرى صور الشخصيّات (لين ٤)');
  assert.match(got.scene_tall, /TARGET CANVAS: 4:7/, 'المخرج يُخبَر بشكل اللوحة');
  assert.deepStrictEqual(got.first, [[1024, 1024]]);
  assert.deepStrictEqual(got.second, [[768, 1344], [768, 1344], [768, 1344], [768, 1344]], 'أكثر من ٤ في الطلب = ٤');
  assert.strictEqual(got.names.length, 5);
  assert.ok(got.names.every((n, i) => n.startsWith('om-00' + (i + 1) + '-')), 'مرقّمة بترتيب صنعها: ' + got.names);
  assert.match(got.counter, /\*\*5\*\* صورة من 30/);
  assert.deepStrictEqual(got.zip, got.names);
  assert.deepStrictEqual(got.empty_frame, [true, true, false], 'إطار أسود أو مسطّح = فشل، والصورة الحقيقيّة تمرّ');
  assert.deepStrictEqual(got.scene_check, [true, false, false], 'المشهد نثر إنجليزيّ طويل، لا صدى للفكرة ولا اعتذار');
  assert.deepStrictEqual(got.canvas, ['', 'TARGET CANVAS: 4:7\n', 'TARGET CANVAS: 7:4\n']);
  assert.deepStrictEqual(got.shrink, [[720, 352], [320, 240]], 'المرجع يُصغَّر لميزانيّته بمضاعفات ١٦، والصغير يبقى');
  // بلا توكن أو توكن مرفوض: الخطوتان. توكن مقبول والملفّ ممنوع (403): لم يضغط Agree، أو توكنه لا يفتح المستودعات المقفلة.
  assert.deepStrictEqual(got.access, [true, true, true, false, true, true, true, true, true], 'الرسالة تسمّي الخطوة الناقصة من جملة الخادم نفسها');
  // تشغيل المالك الثاني (٢ ديسمبر): الخليّة انتهت بعد سطر واحد بلا خطأ — الجهاز قتل العمليّة، والصفحة لا تبقي شيئًا.
  // كلّ خطوة تُكتب في ملفّ يبقى بعد العمليّة، مع الذاكرة كلّ بضع ثوانٍ، والتشغيل التالي يقول أين وقف السابق.
  assert.deepStrictEqual(got.ram, ['RAM 19.1 of 28.6 GB used', ''], 'ذاكرة الجهاز من عدّ النواة نفسه، وبلا عدّ لا سطر');
  assert.deepStrictEqual(got.previous, [2, 'Fatal Python error: Aborted', '', '1', null],
    'خطوات التشغيل السابق وانهياره تُقرأ ثمّ يبدأ ملفّ جديد؛ ومن مات وهو ينزّل ينزّل هذه المرّة بالطريقة العاديّة، ومن تجاوز التنزيل لا');
  assert.deepStrictEqual(got.watch, [true, true, true], 'الخطوة الطويلة: بدايتها، وذاكرتها في أثنائها، ونهايتها');
  assert.strictEqual(got.after_ready, 1);
});

test('قارئ الأوزان بلا ربط الملفّ: كلّ نوع وشكل يرجع كما حُفظ (إن وُجد Python مع torch وsafetensors)', (t) => {
  const py = python(['torch', 'safetensors', 'numpy']);
  if (!py) { t.skip('يحتاج Python مع torch وsafetensors'); return; }
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'om-st-')), 'w.safetensors');
  const script = [
    'import sys, json, torch',
    'from safetensors.torch import save_file',
    'sys.path.insert(0, sys.argv[1])',
    'import studio',
    'torch.manual_seed(0)',
    "w = {'a.weight': torch.randn(7, 5).to(torch.bfloat16), 'b.norm_q.weight': torch.randn(16), 'c': torch.randn(3, 2, 4).half(),",
    "     'd': torch.arange(9, dtype=torch.int64).reshape(3, 3), 'e': torch.tensor(2.5), 'f': torch.tensor([True, False])}",
    'save_file(w, sys.argv[2], metadata={"format": "pt"})',
    'got = dict(studio.read_tensors(sys.argv[2]))',
    "print(json.dumps([sorted(got) == sorted(w)] + [got[k].dtype == w[k].dtype and tuple(got[k].shape) == tuple(w[k].shape) and torch.equal(got[k], w[k]) for k in sorted(w)]))",
  ].join('\n');
  const r = spawnSync(py, ['-X', 'utf8', '-c', script, DIR, file], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1', PYTHONIOENCODING: 'utf-8' } });
  assert.strictEqual(r.status, 0, r.stderr);
  assert.deepStrictEqual(JSON.parse(r.stdout.trim().split('\n').pop()), [true, true, true, true, true, true, true], 'الأسماء والأنواع والأشكال والقيم كما حُفظت');
});

test('الانتباه الخفيف على كروت ما قبل A100: bfloat16 يمرّ بنصف الدقّة ويرجع، والباقي كما هو (إن وُجد Python مع torch)', (t) => {
  // Kaggle ٢ ديسمبر: «Tried to allocate 1.74 GiB» داخل scaled_dot_product_attention بـ bfloat16 على T4، بالمقاس الكامل
  assert.match(fn('load'), /get_device_capability\(i\)\[0\] < 8[\s\S]*light_attention\(\)/, 'يُركَّب على الكروت الأقدم فقط');
  assert.match(studio, /os\.environ\.setdefault\('PYTORCH_CUDA_ALLOC_CONF', 'expandable_segments:True'\)/);
  const py = python(['torch']);
  if (!py) { t.skip('يحتاج Python مع torch'); return; }
  const script = [
    'import sys, json, torch',
    'sys.path.insert(0, sys.argv[1])',
    'import studio',
    'F = torch.nn.functional',
    'orig = F.scaled_dot_product_attention',
    'torch.manual_seed(0)',
    'q, k, v = (torch.randn(1, 4, 64, 32) for _ in range(3))',
    'ref = orig(q, k, v)',
    "studio.LIGHT_ON = {'cpu'}",
    'studio.light_attention(); once = F.scaled_dot_product_attention',
    'def guarded():',
    '    big = torch.nn.Sequential(torch.nn.Linear(4, 4), torch.nn.Linear(4, 4)).half()',
    '    with torch.no_grad():',
    '        big[0].weight.fill_(3e4); big[1].weight.fill_(-3e4)',
    '        raw = big(torch.ones(1, 4).half())',
    '        studio.guard_half(big)',
    '        kept = big(torch.ones(1, 4).half())',
    '    return (not bool(torch.isfinite(raw).all())) and bool(torch.isfinite(kept).all())',
    'studio.light_attention()',
    'out = F.scaled_dot_product_attention(query=q.bfloat16(), key=k.bfloat16(), value=v.bfloat16())',
    'print(json.dumps([once is F.scaled_dot_product_attention and once is not orig, out.dtype == torch.bfloat16,',
    '  float((out.float() - ref).abs().max()) < 0.02, torch.equal(F.scaled_dot_product_attention(q, k, v), ref),',
    '  guarded()]))',
  ].join('\n');
  const r = spawnSync(py, ['-X', 'utf8', '-c', script, DIR], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1', PYTHONIOENCODING: 'utf-8' } });
  assert.strictEqual(r.status, 0, r.stderr);
  assert.deepStrictEqual(JSON.parse(r.stdout.trim().split('\n').pop()), [true, true, true, true, true],
    'يُركَّب مرّة، ويرجّع bfloat16 قريبًا من الدقّة الكاملة، ولا يلمس الدقّة الكاملة؛ وحارس نصف الدقّة يمنع اللانهاية في الطبقات الخطّيّة');
  // ٢ ديسمبر: نصف الدقّة «empty frame (the reader: all finite, largest 11549)» — الفيض داخل شبكة الرسّام
  assert.match(fn('load_painter'), /if dtype == torch\.float16:\s+guard_half\(transformer\)/, 'الحارس على شبكة نصف الدقّة');
  assert.match(fn('load'), /mode == 'float16' and 'empty frame' in last[\s\S]*first_overflow\(pipe, scene\)/, 'إن بقي الإطار أسود: يُسمّى الجزء الذي فاض');
});

test('الرابط الاحتياطي: يلتقط عنوان النفق ويبقى يقرأ، ومن غير عنوان يرجع لا شي بسبب مكتوب (إن وُجد Python)', (t) => {
  // ٢ ديسمبر: كلّ روابط gradio.live ردّت 504، حتى صفحة تجربة فاضية من جهاز المالك، والاستوديو نفسه شغّال
  assert.match(fn('launch'), /backup = backup_link\(demo\.server_port\)[\s\S]*رابط احتياطي/, 'الرابط الثاني يُطبع تحت الأوّل');
  assert.match(fn('backup_link'), /'tunnel', '--no-autoupdate', '--url', f'http:\/\/127\.0\.0\.1:\{port\}'/);
  const py = python(['json']);
  if (!py) { t.skip('يحتاج Python'); return; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'om-tunnel-'));
  const good = path.join(dir, 'good.py');
  const bad = path.join(dir, 'bad.py');
  fs.writeFileSync(good, [
    'import sys, time',
    "print('INF Requesting new quick Tunnel on trycloudflare.com...', flush=True)",
    "for i in range(3000): print('INF filler line', i, flush=True)",
    "print('INF |  https://calm-river-12ab.trycloudflare.com  |', flush=True)",
    "for i in range(3000): print('INF still running', i, flush=True)",
    'time.sleep(30)',
  ].join('\n'));
  fs.writeFileSync(bad, "print('ERR failed to request quick Tunnel', flush=True)\n");
  const script = [
    'import sys, json',
    'sys.path.insert(0, sys.argv[1])',
    'import studio',
    'url = studio.backup_link(7861, [sys.executable, sys.argv[2]], wait=20)',
    'alive = studio._tunnel.poll() is None',
    'studio._tunnel.kill()',
    'none = studio.backup_link(7861, [sys.executable, sys.argv[3]], wait=10)',
    'print(json.dumps([url, alive, none]))',
  ].join('\n');
  const r = spawnSync(py, ['-X', 'utf8', '-c', script, DIR, good, bad], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1', PYTHONIOENCODING: 'utf-8' } });
  assert.strictEqual(r.status, 0, r.stderr);
  const lines = r.stdout.trim().split('\n');
  assert.deepStrictEqual(JSON.parse(lines.pop()), ['https://calm-river-12ab.trycloudflare.com', true, null],
    'العنوان من بين آلاف الأسطر، والنفق حيّ بعده (القراءة مستمرّة)، ومن غير عنوان: لا شي');
  assert.ok(lines.some((l) => /backup link: none \(the tunnel gave no address/.test(l)), 'السبب مكتوب');
  assert.ok(lines.some((l) => /ERR failed to request quick Tunnel/.test(l)), 'وكلام النفق الأخير معه: Kaggle قال «exit code 1» وحده');
});

test('الكتابة على الصورة بخطّ عربي حقيقي: الحركات على حروفها والأرقام بترتيبها، وإعادة الكتابة بلا رسم جديد (إن وُجد Python مع uharfbuzz وfreetype)', (t) => {
  // ٢ ديسمبر: «دعاء الجمعة» من الرسّام طلع مقلوبًا وتحته أسطر مخترعة — «الخط مقلوب»
  assert.match(fn('plan'), /NO_WRITING/, 'الرسّام يُطلب منه دائمًا ألّا يكتب');
  assert.match(fn('paint'), /image\.save\(clean_copy\(path\)\)[\s\S]*write_words\(/, 'النسخة بلا كتابة تُحفظ قبل الكتابة');
  assert.match(fn('build'), /if ask\['last'\]:[\s\S]*reword\(/, '«اكتب على آخر صورة …» من المربّع نفسه: كلام بلا رسم جديد');
  assert.match(studio, /'1 رقعة': \('arefruqaa\/ArefRuqaa-Bold\.ttf', None\)/, 'الخطوط بأرقام ورقة ٣ ديسمبر، والأوّل رقعة');
  const py = python(['PIL', 'uharfbuzz', 'freetype', 'fontTools', 'numpy']);
  if (!py) { t.skip('يحتاج Python مع uharfbuzz وfreetype-py وfonttools وnumpy'); return; }
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'om-words-'));
  const script = fs.readFileSync(path.join(__dirname, 'om-images-words.py'), 'utf8');
  const r = spawnSync(py, ['-X', 'utf8', '-c', script, DIR], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1', OM_IMAGES_OUT: out, OM_IMAGES_FONTS: path.join(os.tmpdir(), 'om-fonts'), PYTHONIOENCODING: 'utf-8' } });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const got = JSON.parse(r.stdout.trim().split('\n').pop());
  if (got.offline) { t.skip('بلا شبكة لتنزيل الخطّ: ' + got.offline); return; }
  assert.deepStrictEqual(got.runs, [['2026', 'ltr'], [' في ', 'rtl'], ['٥٤', 'ltr'], ['عيد الاتحاد ', 'rtl']], 'الأرقام تبقى من اليسار داخل العربي («٥٤» لا «٤٥»)');
  assert.deepStrictEqual(got.latin, [['Happy Eid', 'ltr'], [' عيد مبارك', 'rtl']], 'سطر يبدأ بلاتيني يُقرأ من اليسار');
  assert.deepStrictEqual(got.top, [[1024, 1024], true, true], 'الكلام في الثلث الأعلى');
  assert.ok(got.bottom, 'وتحت حين يُطلب');
  assert.ok(got.same_when_empty, 'بلا كلام: الصورة كما هي');
  assert.ok(got.clean_kept, 'النسخة بلا كتابة محفوظة ومختلفة عن المكتوبة');
  assert.ok(got.room, 'المخرج يُطلب منه ترك مساحة للعنوان');
  assert.deepStrictEqual(got.reword, [true, true, 1, 'سويت **1** صورة من 30.'], 'إعادة الكتابة صورة جديدة في آخر المعرض، ولا تُعدّ من الثلاثين');
  assert.match(got.reword_empty, /اكتب الكلام/);
  assert.deepStrictEqual(got.fallback, [true, true], 'الخطّ المختار يرسم العنوان، والاحتياطي فيه علامات القرآن كلّها');
  assert.ok(got.many, 'خمسة أسطر في أقلّ من ثلث الصورة: صورة لا سبّورة');
});

test('المخرج لا يعلق في تكرار ولا يمرّر حروفًا عربيّة للرسّام (٣ ديسمبر: «اللّه آلّه آلّه…» لين الحدّ) (إن وُجد Python)', (t) => {
  assert.match(fn('load_writer'), /generation_config\.repetition_penalty = WRITER_REPEAT/, 'عقوبة التكرار على المخرج');
  assert.strictEqual((fn('write_scene').match(/return tidy_scene\(upsample_prompt\(/g) || []).length, 2, 'المشهد يُنظَّف في الحالتين');
  const py = python(['json']);
  if (!py) { t.skip('يحتاج Python'); return; }
  const cases = [
    'The Kaaba at dusk. Golden calligraphy reads "دعاء الجمعة" above it, ' + 'اللّه آلّه آلّه '.repeat(40) + 'over a green band.',
    'A dome, a dome, a dome, a dome, under a clear sky.',
    'A man in a white kandura stands by the sea. The sea is calm. The man smiles.',
  ];
  const code = 'import json, sys\nsys.path.insert(0, sys.argv[1])\nimport studio\nprint(json.dumps([studio.tidy_scene(s) for s in json.loads(sys.argv[2])], ensure_ascii=False))';
  const r = spawnSync(py, ['-X', 'utf8', '-c', code, DIR, JSON.stringify(cases)], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1', PYTHONIOENCODING: 'utf-8' } });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const got = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.strictEqual(got[0], 'The Kaaba at dusk. Golden calligraphy reads above it, over a green band.', 'لا حروف عربيّة ولا تكرار');
  assert.strictEqual(got[1], 'A dome, under a clear sky.', 'عبارة مكرّرة تبقى مرّة');
  assert.strictEqual(got[2], cases[2], 'المشهد السليم كما هو');
});

test('الذاكرة لا تكبر صورة بعد صورة (٣ ديسمبر: الجهاز امتلأ بعد الصورة الثانية وأعاد التشغيل) (إن وُجد Python)', (t) => {
  const load = fn('load');
  assert.ok(load.indexOf('blocks_straight_back()') > -1 && load.indexOf('blocks_straight_back()') < load.indexOf('load_writer('), 'الكتل الكبيرة ترجع للجهاز من قبل أيّ تحميل');
  assert.match(fn('blocks_straight_back'), /mallopt\(M_MMAP_THRESHOLD, BIG_BLOCK\)/);
  assert.match(studio, /M_MMAP_THRESHOLD = -3/, 'رقم الخيار في glibc');
  assert.match(fn('draw'), /finally:\s+trim\(\)/, 'بعد كلّ رسمة، نجحت أو فشلت، ترجع الذاكرة المحرّرة');
  assert.match(fn('paint'), /say\(f'image \{len\(drawn\(\)\) \+ 1\}: .*usage\(\)/, 'كلّ صورة تكتب وقتها والذاكرة بعدها');
  const py = python(['ctypes']);
  if (!py) { t.skip('يحتاج Python'); return; }
  const code = 'import sys\nsys.path.insert(0, sys.argv[1])\nimport studio\nprint(studio.blocks_straight_back(), sys.platform)';
  const r = spawnSync(py, ['-c', code, DIR], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1' } });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const [ok, platform] = r.stdout.trim().split('\n').pop().split(' ');
  assert.strictEqual(ok, platform === 'linux' ? 'True' : 'False', 'على لينكس ينطبق، وغيره يرجع بلا خطأ');
});

test('الكلام نفسه (٣ ديسمبر: «انا اطلب دعاء مش كلمة دعاء الجمعه»): آيات حرفًا بحرف، ودعاء عامّ لا ينسب، و١٦ خطًّا ذهبيًّا (إن وُجد Python)', (t) => {
  const quran = JSON.parse(fs.readFileSync(path.join(__dirname, 'om-images-quran.json'), 'utf8'));
  const block = studio.slice(studio.indexOf('QURAN_DUAS = ('), studio.indexOf('\nWRITE_SYSTEM'));
  const duas = [...block.matchAll(/\('([^']+)',\s+'([^']+)',\s+'([\d: ]+)',/g)].map((m) => [m[1].replace(/\\n/g, ' '), m[3]]);
  assert.strictEqual(duas.length, 12, 'اثنا عشر دعاءً من القرآن');
  // NFC: the source writes the shadda before its vowel, this file after it, which Unicode counts as the same text
  const plain = (s) => s.normalize('NFC').replace(/[\u06D6-\u06DC\u06DE]/g, '').replace(/\s+/g, ' ').trim();
  for (const [text, refs] of duas) {
    const verses = plain(refs.split(' ').map((r) => quran[r]).join(' '));
    assert.ok(verses.includes(plain(text)), `«${text}» ليس حرفًا بحرف من ${refs}`);
  }
  assert.match(fn('compose'), /if kind == KINDS\[0\]:\s+return pick_dua\(topic, idea\)/, 'دعاء القرآن من القائمة، لا من المحرّر');
  assert.match(studio, /'دعاء عام': '[^']*لا تقتبس آيات ولا أحاديث، ولا تنسب/, 'الدعاء العامّ لا يقتبس ولا ينسب');
  const py = python(['json']);
  if (!py) { t.skip('يحتاج Python'); return; }
  const code = [
    'import json, sys', 'sys.path.insert(0, sys.argv[1])', 'import studio',
    "r = {'friday': studio.pick_dua('يوم الجمعة').split(chr(10)), 'mother': studio.pick_dua('لأمي').split(chr(10)),",
    "     'none': studio.pick_dua('').split(chr(10))[0],",
    "     'tidy': studio.tidy_words('1. غزل الروح' + chr(10) + '- **عيناك** بحر' + chr(10) + 'Here is a poem' + chr(10) + '«وقلبي» مرسى'),",
    "     'quoting': studio.usable('دعاء' + chr(10) + 'قال رسول الله ﷺ', 'دعاء عام'), 'plain': studio.usable('دعاء' + chr(10) + 'اللهم اغفر لنا', 'دعاء عام'),",
    "     'fake': studio.compose('غزل', 'لزوجتي').split(chr(10))[0], 'fonts': len(studio.FONTS)}",
    'try:', "    studio.compose('شي ثاني')", 'except ValueError as e:', "    r['bad_kind'] = str(e)",
    'print(json.dumps(r, ensure_ascii=False))',
  ].join('\n');
  const r = spawnSync(py, ['-X', 'utf8', '-c', code, DIR], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1', PYTHONIOENCODING: 'utf-8' } });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const got = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.strictEqual(got.friday[0], 'دعاء يوم الجمعة', 'العنوان من الموضوع');
  assert.match(got.friday[got.friday.length - 1], /^(البقرة|إبراهيم|التحريم)  /, 'دعاء فيه ذكر الجمعة أو الخير، ومصدره آخر سطر');
  assert.deepStrictEqual(got.mother.slice(1), ['رَبِّ ارْحَمْهُمَا', 'كَمَا رَبَّيَانِي صَغِيرًا', 'الإسراء  ٢٤'], 'للأمّ: دعاء الوالدين');
  assert.strictEqual(got.none, 'دعاء');
  assert.strictEqual(got.tidy, 'غزل الروح\nعيناك بحر\nوقلبي مرسى', 'بلا ترقيم ولا تنصيص ولا إنجليزي');
  assert.strictEqual(got.quoting, false, 'دعاء عامّ ينسب للنبي ﷺ يُرفض');
  assert.strictEqual(got.plain, true);
  assert.strictEqual(got.fake, 'غزل لزوجتي');
  assert.strictEqual(got.fonts, 16, 'الخطوط الستّة عشر كلّها في الصفحة');
  assert.match(got.bad_kind, /اختر نوع الكلام/);
});

test('الاستوديو يختار (٣ ديسمبر: «تخلي الذكاء الاصطناعي الي يختار»، «يكون اسرع ويختار المكان المناسب الي الكتابة»): نوع الكلام، ومكانه في الجزء الهادئ، والكلام ينكتب وقت الرسم (إن وُجد Python مع numpy)', (t) => {
  assert.match(fn('build'), /plan\(picture_idea\(ask, refs\), refs, ask\['size'\], ask\['count'\], ask\['words'\], AUTO, ask\['style'\], pending\)/,
    'المكان يختاره الاستوديو دائمًا');
  assert.match(studio, /^AUTO = 'خلّه يختار'\nPLACES = \(AUTO, 'فوق', 'تحت'\)/m);
  assert.match(fn('build'), /job = plan\([^\n]*pending\)\n\s+if pending:\n\s+job\['again'\] = \(ask\['kind'\], ask\['topic'\], ask\['idea'\]\)\n\s+job\['words'\] = _helper\.submit\(words_for, \*job\['again'\]\)/,
    'المشهد أوّلًا، ثمّ الكلام على كرت المخرج والرسّام يرسم على الثاني (لا قفل يؤخّر المشهد)');
  assert.match(fn('paint'), /image\.save\(clean_copy\(path\)\)\n\s+words = job\.get\('words'\)\n\s+if isinstance\(words, Future\):/, 'الكلام يُنتظر بعد الرسم لا قبله');
  const py = python(['PIL', 'numpy', 'uharfbuzz', 'freetype', 'fontTools']);
  if (!py) { t.skip('يحتاج Python مع Pillow وnumpy وuharfbuzz وfreetype-py وfonttools'); return; }
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'om-auto-'));
  const r = spawnSync(py, ['-X', 'utf8', path.join(__dirname, 'om-images-auto.py'), DIR], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1', OM_IMAGES_OUT: out, OM_IMAGES_FONTS: path.join(os.tmpdir(), 'om-fonts'), PYTHONIOENCODING: 'utf-8' } });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const got = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.deepStrictEqual(got.kinds, ['دعاء من القرآن', 'تهنئة', 'غزل', 'شعر', 'كلام طيب'], 'النوع من كلام الفكرة إذا ما سمّاه المحرّر');
  assert.match(got.no_idea, /اكتب فكرة الصورة أول/);
  assert.strictEqual(got.auto_dua[0], 'دعاء', 'العنوان من «عن شنو؟» وحده، لا من فكرة الصورة');
  assert.match(got.auto_dua[1], /^(البقرة|إبراهيم|التحريم)  /, 'فكرة فيها الجمعة: دعاء من آياتها، ومصدره آخر سطر');
  assert.strictEqual(got.auto_ghazal, 'غزل لزوجتي');
  assert.ok(got.room, 'الرسّام يترك النصف العلوي هادئًا لكلام لم يُكتب بعد');
  assert.deepStrictEqual(got.places.map((p) => p[0]), ['فوق', 'تحت'], 'سماء هادئة فوق: فوق؛ وهادئ تحت: تحت');
  assert.ok(got.places[0][1] > 0.45 && got.places[0][1] < 0.6, 'الهدوء فوق يصل إلى حدّ المشهد: ' + got.places[0][1]);
  assert.ok(got.busy, 'صورة مزدحمة كلّها: ما في جزء هادئ يكفي');
  if (got.offline) { t.skip('بلا شبكة لتنزيل الخطّ: ' + got.offline); return; }
  assert.deepStrictEqual(got.shrunk, [true, true], 'ستّة أسطر: «فوق» في أقلّ من ثلث الصورة، والاختيار يصغّرها لتبقى في سماء قصيرة');
  assert.ok(got.bottom, 'والهادئ تحت: الكلام تحت');
  assert.ok(got.scene_room, 'المشهد يُطلب منه المكان قبل ما ينكتب الكلام');
  assert.deepStrictEqual(got.painted, [true, 'غزل', true], 'الكلام اللي انكتب وقت الرسم ينكتب على الصورة');
  assert.deepStrictEqual(got.missed, ['المحرّر ما كتب', '', true], 'المحرّر فشل: الصورة تبقى بلا كلام، والسبب على الصفحة');
  // ٣ ديسمبر: أوّل صورة بالرسّام الأخفّ طلعت بلا غزل (رُفض مرّتين وقت الرسم)، و«اكتب الكلام» بعدها كتبه من أوّل مرّة
  assert.deepStrictEqual(got.again, [null, 'غزل', true], 'رُفض وقت الرسم: يُكتب مرّة ثانية بعد الرسم وينزل على الصورة');
  assert.deepStrictEqual(got.again_missed, ['اختر نوع الكلام أول.', ''], 'والثانية فشلت أيضًا: سببها هي على الصفحة');
  assert.match(fn('compose'), /say\(f'words not usable \(\{kind\}, try \{i \+ 1\}\): \{said\[:240\]!r\}'\)/, 'الجواب المرفوض في السجلّ: سبب الإصلاح القادم');
  assert.doesNotMatch(studio, /دقيقة ونص للصورة|الصورة تاخذ كم دقيقة/, 'الصفحة لا تقول دقائق بعد الرسّام الأخفّ');
});

test('الرسّام الأخفّ (٣ ديسمبر: «الي اريد الصوره تطلع بي ثواني وليس دقائق»): نسخة صغيرة عشوائيّة منه ترسم بكود الاستوديو نفسه، من نصّ ومن صور، بدقّة كاملة ونصفها (إن وُجد Python مع torch وdiffusers)', (t) => {
  const py = python(['torch', 'diffusers', 'transformers', 'tokenizers', 'accelerate']);
  if (!py) { t.skip('يحتاج Python مع torch وdiffusers وtransformers وaccelerate'); return; }
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'om-painter-'));
  const r = spawnSync(py, ['-X', 'utf8', path.join(__dirname, 'om-images-painter.py'), DIR, path.join(out, 'painter')], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1', OM_IMAGES_OUT: out, PYTHONIOENCODING: 'utf-8' } });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const got = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.ok(got.reader_outside, 'قارئ النصّ خارج الخطّ، عند الاستوديو');
  assert.deepStrictEqual(got.read, [1, 64, 48], 'ثلاث طبقات القارئ (٩، ١٨، ٢٧) متجاورة كما يقرؤها صانعوه');
  assert.deepStrictEqual(got.text, [[128, 96], 'RGB', true], 'صورة من نصّ بالمقاس المطلوب، والبذرة نفسها تعطي الصورة نفسها');
  assert.deepStrictEqual(got.refs, [[128, 128], [128, 128], [128, 128]], 'صورة مرجعيّة، وصورتان، وصورة مع لقطة وجهها');
  assert.deepStrictEqual(got.half[0], [128, 96]);
  assert.ok(got.half[1].includes('torch.float16'), 'التحميل قطعة قطعة بنصف الدقّة مع الحارس');
  assert.deepStrictEqual(got.bf16, [128, 96], 'bfloat16 عبر الانتباه الخفيف');
  assert.strictEqual(got.hooks, 0, 'لا تناوب على الكرت');
  assert.deepStrictEqual(got.face_pass, [[['Replace only the face of', 64, 64, 2]], true], 'مرور الوجه يرسم بالرسّام نفسه: المربّع ولقطة صاحبه، ولا يُبقي الأبعد');
});

test('مربّع واحد (٣ ديسمبر: «الطلب من مكان واحد… مش من 10 اماكن»، «الخط واحد رئيسي الي هو خط الرقعه»، «الخط صغير ومرتب مش فوق الصوره ويغطي») (إن وُجد Python)', (t) => {
  const page = fn('build');
  assert.strictEqual((page.match(/gr\.Textbox\(/g) || []).length, 2, 'مربّع الطلب، ومربّع المشهد للقراءة فقط');
  assert.doesNotMatch(page, /gr\.(Dropdown|Radio|Slider)\(/, 'لا قوائم ولا اختيارات: الطلب يقول كلّ شي');
  assert.match(page, /go\.click\(on_go, \[request, refs\]/);
  assert.match(studio, /^MAX_SHARE = 0\.25 /m, 'الكلام لا يأخذ أكثر من ربع الطول، ومع الحافّة يبقى في الثلث');
  assert.match(studio, /^DEFAULT_FONT = '1 رقعة'$/m, 'الرقعة الخطّ الرئيسيّ');
  assert.match(studio, /^MOST_LINES = 5 /m, 'عنوان وأربعة أسطر على الأكثر');
  const py = python(['json']);
  if (!py) { t.skip('يحتاج Python'); return; }
  const cases = [
    'صورة بحر وجبال وقت الشروق وعليها غزل لزوجتي',
    'دعاء يوم الجمعة على صورة مسجد بخط كوفي عريض',
    'بنت شعرها طويل في حديقة، طولي',
    'صورة مجلس عربي ومكتوب عليها «حياكم الله / في مجلسنا»',
    'صورتين لصقر في الصحراء وعليها شعر بالخط الديواني',
    'اكتب على آخر صورة تهنئة بالعيد',
    'وردة حمراء وعليها كلام عن الحب',
    'عائلة إماراتية في العيد وعليها تهنئة بخط 9 عرضي',
    'صورة قارب وقت الغروب ومكتوب عليها: يا بحر\nخذني معك',
    'مسجد الشيخ زايد وعليها دعاء للوالدين وخط رقم ١٥',
    'غزل لزوجتي',
    'اكتب كلام غزل مع تنظيف الصوره',
    'سولي صوره ليله قمريه مع كلام غزل لي زوجتي',
    'اكتب لي كلام',
  ];
  const code = ['import json, sys', 'sys.path.insert(0, sys.argv[1])', 'import studio',
    'r = [studio.understand(c) for c in json.loads(sys.argv[2])]',
    "r.append([studio.picture_idea(a, refs) for a in (r[10], r[11], r[13], r[3]) for refs in (['photo'], [])])",
    "r.append(studio.picture_idea(studio.understand(''), []))",
    "r.append(studio.tidy_words(chr(10).join('سطر ' + str(i) for i in 'ابجدهوز')).count(chr(10)) + 1)",
    'print(json.dumps(r, ensure_ascii=False))'].join('\n');
  const r = spawnSync(py, ['-X', 'utf8', '-c', code, DIR, JSON.stringify(cases)], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1', PYTHONIOENCODING: 'utf-8' } });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const got = JSON.parse(r.stdout.trim().split('\n').pop());
  const pick = (a) => [a.idea, a.kind, a.topic, a.words, a.style, a.size, a.count, a.last, a.note];
  const R = '1 رقعة';
  assert.deepStrictEqual(pick(got[0]), ['صورة بحر وجبال وقت الشروق', 'غزل', 'لزوجتي', '', R, 'مربّع', 1, false, ''], 'نوع الكلام وموضوعه، والفكرة للمخرج بدونهما');
  assert.deepStrictEqual(pick(got[1]), ['على صورة مسجد', 'دعاء من القرآن', 'يوم الجمعة', '', '7 كوفي عريض', 'مربّع', 1, false, ''], 'الخطّ باسمه');
  assert.deepStrictEqual(pick(got[2]), ['بنت شعرها طويل في حديقة، طولي', null, '', '', R, 'طولي (جوال)', 1, false, ''], '«شعرها» ليس شعرًا: بلا كلام، والمقاس من «طولي»');
  assert.deepStrictEqual(pick(got[3]), ['صورة مجلس عربي', null, '', 'حياكم الله\nفي مجلسنا', R, 'مربّع', 1, false, ''], 'كلامه هو بين « »، و/ سطر جديد');
  assert.deepStrictEqual(pick(got[4]), ['صورتين لصقر في الصحراء', 'شعر', '', '', R, 'مربّع', 2, false, ' ما عندي الخط الديواني، كتبته بالرقعة.'], 'خطّ ما عندي: يقول ويكتب بالرقعة');
  assert.deepStrictEqual(pick(got[5]).slice(1, 3).concat(pick(got[5])[7]), ['تهنئة', 'بالعيد', true], 'على آخر صورة بلا رسم');
  assert.deepStrictEqual(pick(got[6]).slice(0, 3), ['وردة حمراء عن الحب', 'خلّه يختار', ''], '«كلام» بلا نوع: الاستوديو يختار من الفكرة');
  assert.deepStrictEqual(pick(got[7]).slice(4, 6), ['9 ملصق', 'عرضي'], 'الخطّ برقمه في الورقة');
  assert.deepStrictEqual(pick(got[8]).slice(0, 4), ['صورة قارب وقت الغروب', null, '', 'يا بحر\nخذني معك'], 'بعد «مكتوب عليها:» كلامه');
  assert.deepStrictEqual(pick(got[9]).slice(1, 5), ['دعاء من القرآن', 'للوالدين', '', '15 أنيق'], 'رقم بالهنديّ');
  assert.deepStrictEqual(pick(got[10]).slice(0, 3), ['', 'غزل', 'لزوجتي'], 'كلام بلا صورة: لا فكرة رسم من كلمات الطلب');
  // ٣ ديسمبر: «اكتب كلام غزل مع تنظيف الصوره» وصل المخرج «اكتب كلام» فرسم الرسّام حروفًا مخترعة تحت كلامه
  assert.deepStrictEqual(pick(got[11]).slice(0, 3), ['تنظيف الصوره', 'غزل', ''], 'كلمات طلب الكتابة لا توصل المخرج، و«مع…» صورة لا موضوع');
  assert.deepStrictEqual(pick(got[12]).slice(0, 3), ['سولي صوره ليله قمريه', 'غزل', 'لي زوجتي'], 'ولا «مع كلام» في آخر الفكرة');
  assert.deepStrictEqual(pick(got[13]).slice(0, 2), ['', 'خلّه يختار']);
  const S = 'الصورة نفسها كما هي، بالشخص نفسه ووجهه ولبسه ومكانه';
  assert.deepStrictEqual(got[14], [S, 'صورة جميلة هادئة تناسب غزل لزوجتي', 'تنظيف الصوره', 'تنظيف الصوره', S, 'صورة جميلة هادئة تناسب الكلام', 'صورة مجلس عربي', 'صورة مجلس عربي'],
    'طلب كلام وحده: صورته كما هي، أو صورة هادئة تناسب الكلام؛ وفكرته إن قالها');
  assert.strictEqual(got[15], '', 'طلب فاضي يبقى فاضي: «اكتب فكرة الصورة أول»');
  assert.match(fn('build'), /plan\(picture_idea\(ask, refs\), refs,/, 'الزرّ يرسم ما تقرّره picture_idea');
  for (const w of ['اكتب', 'كلام', 'مع', 'عليها']) assert.ok(!got.slice(0, 14).some((a) => a.idea.split(' ').includes(w)), `لا «${w}» على حافّة أيّ فكرة`);
  assert.strictEqual(got[16], 5, 'المحرّر لا يكتب أكثر من عنوان وأربعة أسطر');
});

test('الملامح (٣ ديسمبر: «الشكل تغير الملامح»): صورة الشخص توصل الرسّام ومعها لقطة مكبّرة لوجهه، والمشهد يسمّيها أوّلًا؛ والكلام في سطر واحد طويل ينقسم أسطرًا (إن وُجد Python مع Pillow وnumpy)', (t) => {
  assert.match(fn('plan'), /faces = face_refs\(images\)/, 'كلّ طلب بصور يمرّ على الوجوه');
  assert.match(fn('plan'), /ImageOps\.exif_transpose\(Image\.open\(path\)\)/, 'صورة الجوال واقفة كما يراها المخرج');
  assert.match(fn('paint'), /faces=job\.get\('faces', \(\)\)/, 'اللقطات توصل الرسّام');
  assert.match(studio, /^FACE_FINDER = \('opencv\/face_detection_yunet', 'face_detection_yunet_2023mar\.onnx', '[0-9a-f]{40}'\)$/m, 'كاشف OpenCV الرسميّ بنسخة مثبّتة، يشتغل على الجهاز');
  assert.match(fn('compose'), /ask if i == 0 else f'\{ask\} \{ARABIC_ONLY\}'/, 'المحاولة الثانية تطلب العربي وسطرًا سطرًا');
  assert.doesNotMatch(studio, /اضغط «اكتب الكلام»/, 'لا زرّ اختفى من الصفحة في رسائلها');
  assert.match(studio, /^WORDS_MISSED = '.*بين « »\.'$/m, 'الرسالة تدلّه على ما في الصفحة');
  const py = python(['PIL', 'numpy', 'huggingface_hub']);
  if (!py) { t.skip('يحتاج Python مع Pillow وnumpy وhuggingface_hub'); return; }
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'om-faces-'));
  const r = spawnSync(py, ['-X', 'utf8', path.join(__dirname, 'om-images-faces.py'), DIR], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1', OM_IMAGES_OUT: out, PYTHONIOENCODING: 'utf-8' } });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const got = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.deepStrictEqual(got.one, [305, 120, 180], 'مربّع حول الوجه بأطول ضلعيه');
  assert.deepStrictEqual(got.close, [[384, 384], 1], 'صورة لين الخصر: لقطة ٢٫٢ وجه من الأصل، بلا تكبير، من الصورة ١');
  assert.deepStrictEqual(got.selfie, [true, []], 'سيلفي قريبة: لا لقطة زيادة');
  assert.strictEqual(got.pair, null, 'شخصان بحجم واحد: لا وجه يُخلط بآخر');
  assert.deepStrictEqual(got.behind, [385, 200, 230], 'وجه صغير بعيد في الخلف لا يُحسب');
  assert.deepStrictEqual(got.big, [1133, 586, 547], 'صورة جوال كبيرة: تُقرأ بـ١٠٢٤ والمربّع يرجع لبكسلاتها');
  assert.deepStrictEqual(got.three, [], 'ثلاث صور: بلا لقطات (كلّها صغيرة والصورة أبطأ)');
  assert.deepStrictEqual(got.edge, [[256, 256]], 'وجه على الحافّة: اللقطة داخل الصورة');
  assert.strictEqual(got.line, 'The third image is a close-up of the face of the same person as in the first image, not another person and not a picture to show: in the new image that person has exactly this face, with the same face shape, eyes, eyebrows, nose, lips, skin tone and age. The fourth image is a close-up of the face of the same person as in the second image, not another person and not a picture to show: in the new image that person has exactly this face, with the same face shape, eyes, eyebrows, nose, lips, skin tone and age.');
  assert.deepStrictEqual(got.job, [1, [[384, 384]], true], 'الطلب: الصورة، ولقطة وجهها، والمشهد يبدأ بها');
  assert.deepStrictEqual(got.plain, [], 'بلا صور: بلا لقطات');
  assert.deepStrictEqual(got.no_finder[0], [], 'بلا كاشف: الصور وحدها كما كانت');
  assert.match(got.no_finder[1][0], /^face close-up skipped: AttributeError/, 'والسجلّ يقول ليش');
  assert.deepStrictEqual(got.exif, [20, 40], 'صورة جوال بملاحظة الدوران تقف قبل أيّ شي');
  assert.strictEqual(got.one_line, 'يا قمر الليل\nأنت نور عيني وسكني\nوفي قربك يطيب العمر ويحلو المساء', 'سطر طويل: ينقسم عند الفواصل');
  assert.strictEqual(got.no_marks, 'يا قمر الليل أنت نور عيني\nوسكني وفي قربك يطيب العمر ويحلو\nالمساء والسهر', 'وبلا فواصل: كلّ ستّ كلمات');
  assert.strictEqual(got.short, 'ليلة قمرية', 'سطر قصير يبقى');
  // ٣ ديسمبر: «اذا صورتين يغير ملامح الوجه» — كلّ وجه مرسوم مع صاحبه، يُعاد رسمه وحده، ويبقى فقط إن صار أقرب
  assert.deepStrictEqual(got.pass.slice(0, 4), [[0, 0, 255], [255, 0, 0], [[255, 0, 0], [0, 0, 255]], [[512, 512], [512, 512]]], 'الوجه الأزرقيّ لصاحب الصورة ٢ والأحمريّ لصاحب ١، كلّ واحد بمربّع ٥١٢');
  assert.deepStrictEqual(got.pass[4], ['face pass: photo 1: likeness 0.59 -> 1.00, redrawn, kept (0 s)', 'face pass: photo 2: likeness 0.54 -> 1.00, redrawn, kept (0 s)'], 'القرب قبل وبعد في السجلّ');
  assert.deepStrictEqual(got.pass.slice(5), [true, true, true], 'ما خارج الوجه، والوجه البعيد الصغير، كما رُسم');
  assert.deepStrictEqual(got.worse, [true, ['face pass: photo 1: likeness 0.59 -> 0.33, redrawn, dropped (0 s)']], 'أبعد من الصورة: يبقى الرسم الأوّل');
  assert.deepStrictEqual(got.enough, [true, ['face pass: photo 1: likeness 0.98, already like the photo']], 'شبيه بصورته أصلًا: لا يُعاد رسمه (أسرع)');
  assert.deepStrictEqual(got.pairs, [[[0, 1], [1, 0]], [[0, 1]], [[1, 0]], []], 'أعلى مجموع قرب: شخص لكلّ وجه');
  assert.deepStrictEqual(got.none, [true, ['face pass: no face big enough in the picture'], true], 'بلا وجه أو بلا صور: الصورة كما هي');
  assert.match(fn('paint'), /image = fix_faces\(image, job\.get\('people', \[\]\), seed\)/, 'كلّ صورة بصور أشخاص تمرّ على الوجوه');
  assert.match(studio, /^FACE_PRINTS = \('opencv\/face_recognition_sface', 'face_recognition_sface_2021dec\.onnx', '[0-9a-f]{40}'\)$/m, 'مطابق OpenCV الرسميّ بنسخة مثبّتة');
});

test('وجه الصورة نفسه (٤ ديسمبر: «مغير ملامح الشخصيات»): يُنقل على الوجه المرسوم قبل إعادة الرسم، ويُرفض لرأس ملتفت أو وجه صغير (إن وُجد Python مع Pillow وnumpy وOpenCV)', (t) => {
  assert.match(fn('find_people'), /'photo': image, 'row': row/, 'كلّ شخص معه صورته ونقاط وجهه');
  assert.match(fn('fix_faces'), /\(\('photo face', moved\), \('redrawn', redrawn\)\)/, 'وجه الصورة أوّلًا، ثمّ الرسّام');
  const py = python(['PIL', 'numpy', 'cv2']);
  if (!py) { t.skip('يحتاج Python مع Pillow وnumpy وOpenCV'); return; }
  const r = spawnSync(py, ['-X', 'utf8', path.join(__dirname, 'om-images-move.py'), DIR], { encoding: 'utf8', env: { ...process.env, OM_IMAGES_FAKE: '1', PYTHONIOENCODING: 'utf-8' } });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const got = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.deepStrictEqual(got.moved, ['', true, true, true, true, true, true], 'الأنف الغامق من الصورة في مكانه، ولون البشرة لون الرسم، وما خارج البيضاويّ كما هو');
  assert.deepStrictEqual(got.turned, [null, 'the head is turned another way (points miss by 0.42)'], 'رأس ملتفت لجهة ثانية: لا يُنقل');
  assert.deepStrictEqual(got.tiny, [null, 'the face in the photo is too small (x6.0)'], 'وجه صغير في صورته: لا يُكبَّر ضبابيًّا');
  assert.deepStrictEqual(got.pass, [['face pass: photo 1: likeness 0.53 -> 0.89, photo face, kept (0 s)'], [], true], 'نُقل وصار أقرب: يبقى، والرسّام ما يُستدعى');
  assert.deepStrictEqual(got.turned_pass, [['face pass: photo 1: photo face not moved: the head is turned another way (points miss by 0.42)', 'face pass: photo 1: likeness 0.53 -> 0.39, redrawn, dropped (0 s)'], [4]], 'الملتفت: السجلّ يقول ليش، والرسّام يعيده');
});
