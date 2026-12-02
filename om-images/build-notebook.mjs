// Builds om-images/om-images.ipynb: the Kaggle/Colab notebook that runs the owner's private image
// studio (studio.py) on a free GPU.   node om-images/build-notebook.mjs   (--check: is it up to date?)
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

محرّك صور ملكك: نموذج مفتوح المصدر يشتغل على كرت Kaggle المجاني باسمك. ما في شركة تحاسبك بالصورة.

**الخطوات (مرة وحدة كل جلسة):**
1. يمين الصفحة ← **Settings** ← Accelerator: **GPU T4 x2**، و Internet: **On**.
2. فوق: **Run All**. خلّ الصفحة مفتوحة.
3. أول مرة ياخذ تقريبًا ١٠ دقايق (ينزّل النموذج ويجرّب صورة). لما يخلص يطلع تحت سطر فيه رابط ينتهي بـ **gradio.live**.
4. افتح الرابط (من الجوال أو الكمبيوتر) واكتب وصف الصورة واضغط «ولّد».

الصور تنحفظ عندك، وفي الصفحة زر ينزّلها كلها في ملف واحد. لما تسكّر صفحة Kaggle يوقف المحرّك؛ شغّله مرة ثانية متى ما تبي.
`;

const SETUP = `
# المكتبات اللي يحتاجها النموذج (نفس نسخة معاينته الرسمية).
import subprocess, sys
subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '-U', 'diffusers==0.41.0', 'transformers', 'accelerate', 'safetensors', 'gradio'], check=True)  # -U: the machine's own older copies cannot load this model
# الجهاز المجّاني عليه نسخة قديمة من مكتبة اختيارية (torchao) تكسر تحميل النموذج، وما نستعملها: نشيلها قبل أي استيراد.
subprocess.run([sys.executable, '-m', 'pip', 'uninstall', '-y', '-q', 'torchao'], check=False)
gpus = subprocess.run(['nvidia-smi', '--query-gpu=name,memory.total', '--format=csv,noheader'], capture_output=True, text=True).stdout.strip()
print('GPU:', gpus or 'NONE')
# اختياري: لو علّمت على السر HF_TOKEN من Add-ons ← Secrets يصير تنزيل النموذج أثبت. بدونه يشتغل عادي.
try:
    import os
    from kaggle_secrets import UserSecretsClient
    os.environ['HF_TOKEN'] = UserSecretsClient().get_secret('HF_TOKEN')
    print('HF_TOKEN: attached')
except Exception:
    print('HF_TOKEN: not attached (fine)')
assert gpus, 'ما في كرت: يمين الصفحة ← Settings ← Accelerator ← GPU T4 x2'
`;

const RUN = `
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
