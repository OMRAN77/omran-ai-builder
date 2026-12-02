// Builds om-images/om-images.ipynb: the Kaggle notebook that runs the owner's private image studio
// (studio.py: a scene writer and a painter) on the free pair of GPUs.   node om-images/build-notebook.mjs   (--check: is it up to date?)
// The notebook must stand alone, so studio.py is written into it; tests/om-images-studio.test.cjs
// fails when the committed notebook is not a fresh build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, 'om-images.ipynb');
const lines = (text) => text.replace(/^\n+|\n+$/g, '').split('\n').map((l, i, a) => (i < a.length - 1 ? l + '\n' : l));
const md = (text) => ({ cell_type: 'markdown', metadata: {}, source: lines(text) });
const code = (text) => ({ cell_type: 'code', execution_count: null, metadata: {}, outputs: [], source: lines(text) });

const INTRO = `
# استوديو الصور الخاص

اكتب فكرتك بالعربي: **المخرج** يكتب المشهد كامل، و**الرسام** يرسمه. الاثنين يشتغلون على كرتين Kaggle المجانية باسمك، بدون ما تدفع بالصورة.

**مرة وحدة بس:**
1. افتح https://huggingface.co/black-forest-labs/flux-3-image-klein بحسابك واضغط **Agree** (رخصة الرسام).
2. هني في Kaggle: **Add-ons ← Secrets** وفعّل **HF_TOKEN** لهالنوتبوك.

**كل جلسة:**
1. يمين الصفحة ← **Session options** ← Accelerator: **GPU T4 x2**، و Internet: **On**.
2. فوق: **Run All**. خلّ الصفحة مفتوحة.
3. أول مرة تقريبًا ١٥ دقيقة (ينزّل ٤٠ جيجا ويجرّب صورتين). لما يخلص يطلع سطر **MODEL READY** ورابط ينتهي بـ **gradio.live**.
4. افتح الرابط (من الجوال أو الكمبيوتر)، اكتب فكرتك واضغط «ولّد». الصورة تاخذ كم دقيقة.

الصور تنحفظ عندك، وفي الصفحة زر ينزّلها كلها في ملف واحد. لما تسكّر صفحة Kaggle يوقف المحرّك؛ شغّله مرة ثانية متى ما تبي.
`;

const SETUP = `
# المكتبات اللي يحتاجها المخرج والرسام (أول نسخة رسمية فيها الاثنين).
import subprocess, sys
subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '-U', 'diffusers==0.43.0', 'transformers', 'accelerate', 'safetensors', 'gradio', 'bitsandbytes', 'uharfbuzz', 'freetype-py'], check=True)  # -U: the machine's own older copies cannot load these models
# الجهاز المجّاني عليه نسخة قديمة من مكتبة اختيارية (torchao) تكسر تحميل النموذج، وما نستعملها: نشيلها قبل أي استيراد.
subprocess.run([sys.executable, '-m', 'pip', 'uninstall', '-y', '-q', 'torchao'], check=False)
gpus = subprocess.run(['nvidia-smi', '--query-gpu=name,memory.total', '--format=csv,noheader'], capture_output=True, text=True).stdout.strip()
print('GPU:', gpus or 'NONE')
# ملفات الرسام مقفلة لين تضغط Agree في صفحته، والسر HF_TOKEN هو اللي يفتحها.
try:
    import os
    from kaggle_secrets import UserSecretsClient
    os.environ['HF_TOKEN'] = UserSecretsClient().get_secret('HF_TOKEN')
    print('HF_TOKEN: attached')
except Exception:
    print('HF_TOKEN: NOT attached -- Add-ons > Secrets > HF_TOKEN on')
assert len(gpus.splitlines()) >= 2, 'يبي كرتين: يمين الصفحة ← Session options ← Accelerator ← GPU T4 x2'
`;

const RUN = `
# أحدث نسخة من الاستوديو: أي تصليح بعد ما فتحت هالنوتبوك يوصلك هني بـ Run All، بدون رابط جديد.
import json, urllib.request
BRANCH, REPO = 'claude/om-images-studio', 'OMRAN77/omran-ai-builder'
try:
    sha = json.load(urllib.request.urlopen(f'https://api.github.com/repos/{REPO}/commits/{BRANCH}', timeout=20))['sha']
    code = urllib.request.urlopen(f'https://raw.githubusercontent.com/{REPO}/{sha}/om-images/studio.py', timeout=60).read().decode('utf-8')
    compile(code, 'studio.py', 'exec')  # a broken download never replaces the working copy
    open('studio.py', 'w', encoding='utf-8').write(code)
    print('studio.py: newest version', sha[:8])
except Exception as e:
    print('studio.py: the copy in this notebook (no update:', type(e).__name__, str(e)[:120], ')')
# يشغّل الاستوديو. الرابط اللي ينتهي بـ gradio.live هو صفحتك. خلّ هالخلية شغّالة طول ما تستخدمه.
import studio
studio.launch()
`;

export function build() {
  const studio = fs.readFileSync(path.join(here, 'studio.py'), 'utf8').replace(/\r\n/g, '\n').replace(/\n+$/, '') + '\n';
  const nb = {
    cells: [md(INTRO), code(SETUP), code('%%writefile studio.py\n' + studio), code(RUN)],
    metadata: {
      kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
      language_info: { name: 'python' },
      kaggle: { accelerator: 'nvidiaTeslaT4', isInternetEnabled: true, isGpuEnabled: true },
    },
    nbformat: 4,
    nbformat_minor: 4,
  };
  return JSON.stringify(nb, null, 1) + '\n';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const text = build();
  if (process.argv.includes('--check')) process.exit(fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') === text ? 0 : 1);
  fs.writeFileSync(OUT, text);
  console.log('wrote om-images/om-images.ipynb');
}
