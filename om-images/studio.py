"""The owner's private image studio: an open-weights image model on a GPU he controls, behind one page.

The owner (2 Dec 2026): «تبنيلي موضوع الصور خاصه لي انا مش من نانو وgpt … فقط الصور مش الفيديوهات لاتدمج لين
ماسوي 30 صوره». No provider is called: the model (FLUX.2 klein 4B, Apache-2.0, text-to-image and
reference-image editing in one network) is downloaded once and runs on the machine this file runs on.
Today that machine is the free Kaggle GPU (his own PC has a 2 GB card); the same file runs unchanged
on a 16 GB+ card at home.

  python studio.py            the page, with a private link
  OM_IMAGES_FAKE=1 ...        the page with a drawn stand-in instead of the model (tests, no GPU)

Nothing here names the model on the page: the page is his, the names are for whoever reads the code.
"""
import os
import random
import time
import zipfile
from pathlib import Path

MODEL = 'black-forest-labs/FLUX.2-klein-4B'
STEPS, GUIDANCE = 4, 1.0            # the distilled model's own settings
GOAL = 30                           # the owner's trial: 30 images before anything is merged into the app
OUT = Path(os.environ.get('OM_IMAGES_OUT', '/kaggle/working/om-images' if Path('/kaggle/working').exists() else 'om-images-out'))
FAKE = os.environ.get('OM_IMAGES_FAKE') == '1'
SIZES = {                           # label -> (width, height); multiples of 16, about one megapixel
    'مربّع': (1024, 1024),
    'طولي (جوال)': (768, 1344),
    'عرضي': (1344, 768),
}
MAX_REFS = 4

_pipe = None
_mode = ''


def looks_empty(image):
    """A black or flat frame: what a half-precision overflow gives instead of a picture."""
    small = image.convert('L').resize((32, 32))
    px = list(small.getdata())
    mean = sum(px) / len(px)
    spread = (sum((p - mean) ** 2 for p in px) / len(px)) ** 0.5
    return mean < 6 or spread < 3


def precisions():
    """The order to try. bfloat16 is the model's own precision, but only newer cards compute it
    natively; the free Kaggle card (T4) emulates it, slowly. There half precision goes first, with the
    decoder kept in full precision (a half-precision decoder is what overflows into black frames)."""
    import torch
    try:
        native = torch.cuda.is_bf16_supported(including_emulation=False)
    except TypeError:  # an older torch: no such argument
        native = torch.cuda.get_device_capability()[0] >= 8
    return ('bfloat16', 'float16') if native else ('float16', 'bfloat16')


def _load(mode):
    import torch
    from diffusers import Flux2KleinPipeline
    pipe = Flux2KleinPipeline.from_pretrained(MODEL, torch_dtype=getattr(torch, mode))
    if mode == 'float16':
        pipe.vae.to(torch.float32)
    pipe.enable_model_cpu_offload()  # one part on the card at a time: fits a 16 GB card with room to spare
    return pipe


def draw(pipe, mode, **kwargs):
    """One image. In float16 the pipeline stops at the latents and the full-precision decoder finishes."""
    if mode != 'float16':
        return pipe(**kwargs).images[0]
    import torch
    with torch.no_grad():
        latents = pipe(output_type='latent', **kwargs).images
        image = pipe.vae.decode(latents.to(pipe.vae.dtype), return_dict=False)[0]
    out = pipe.image_processor.postprocess(image.detach(), output_type='pil')[0]
    pipe.maybe_free_model_hooks()
    return out


def self_test(pipe, mode):
    """Both things the page does, small: a picture from words, and that picture as a reference. Raises
    when either fails or comes out empty, so the link is never shown over a model that cannot draw."""
    base = dict(height=512, width=512, guidance_scale=GUIDANCE, num_inference_steps=STEPS)
    first = draw(pipe, mode, prompt='a red apple on a white table', **base)
    if looks_empty(first):
        raise RuntimeError('empty frame from text')
    second = draw(pipe, mode, prompt='the same apple on a wooden table', image=[first], **base)
    if looks_empty(second):
        raise RuntimeError('empty frame from a reference image')


def load():
    """The model, in the first precision that passes the self-test on this card."""
    global _pipe, _mode
    if _pipe is not None:
        return _pipe
    if FAKE:
        _pipe, _mode = 'fake', 'fake'
        return _pipe
    last = None
    for mode in precisions():
        pipe = None
        try:
            t = time.time()
            pipe = _load(mode)
            print(f'model loaded ({mode}) in {round(time.time() - t)} s, drawing two test images...', flush=True)
            t = time.time()
            self_test(pipe, mode)
            _pipe, _mode = pipe, mode
            print(f'MODEL READY ({mode}): two test images in {round(time.time() - t)} s', flush=True)
            return _pipe
        except Exception as e:  # the next precision
            last = e
            print(f'{mode} did not work here: {type(e).__name__} {str(e)[:300]}', flush=True)
            del pipe
            import gc
            import torch
            gc.collect()
            torch.cuda.empty_cache()
    raise RuntimeError(f'the model could not draw on this card: {last}')


def _fake(prompt, width, height, seed, refs):
    """A drawn card with the request on it, so the page can be tested with no GPU."""
    from PIL import Image, ImageDraw
    rnd = random.Random(seed)
    img = Image.new('RGB', (width, height), (rnd.randrange(40, 200), rnd.randrange(40, 200), rnd.randrange(40, 200)))
    d = ImageDraw.Draw(img)
    d.rectangle([40, 40, width - 40, height - 40], outline=(255, 255, 255), width=6)
    d.text((70, 70), f'{width}x{height} seed {seed} refs {len(refs)}', fill=(255, 255, 255))
    d.text((70, 110), prompt[:60].encode('ascii', 'replace').decode(), fill=(255, 255, 255))
    return img


def made():
    return sorted(OUT.glob('*.png'))


def generate(prompt, refs, size, count):
    """One request from the page -> the new images' paths."""
    prompt = (prompt or '').strip()
    if not prompt:
        raise ValueError('اكتب وصف الصورة أول.')
    width, height = SIZES.get(size, SIZES['مربّع'])
    count = max(1, min(4, int(count or 1)))
    images = []
    for item in (refs or [])[:MAX_REFS]:
        from PIL import Image
        path = item[0] if isinstance(item, (list, tuple)) else item
        images.append(path if hasattr(path, 'size') else Image.open(path).convert('RGB'))
    pipe = load()
    OUT.mkdir(parents=True, exist_ok=True)
    paths = []
    for _ in range(count):
        seed = random.randrange(2 ** 31)
        if FAKE:
            image = _fake(prompt, width, height, seed, images)
        else:
            import torch
            kwargs = dict(prompt=prompt, height=height, width=width, guidance_scale=GUIDANCE, num_inference_steps=STEPS,
                          generator=torch.Generator(device='cpu').manual_seed(seed))
            if images:
                kwargs['image'] = images
            image = draw(pipe, _mode, **kwargs)
        path = OUT / f'om-{len(made()) + 1:03d}-{seed}.png'
        image.save(path)
        paths.append(str(path))
    return paths


def bundle():
    """Every image made so far in one file to download."""
    OUT.mkdir(parents=True, exist_ok=True)
    z = OUT.parent / 'om-images.zip'
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_STORED) as f:
        for p in made():
            f.write(p, p.name)
    return str(z)


def counter():
    n = len(made())
    return f'سويت **{n}** صورة من {GOAL}.' + (' وصلت العدد، قول لي رايك.' if n >= GOAL else '')


CSS = '''
.gradio-container { direction: rtl; max-width: 900px !important; }
.gradio-container p, .gradio-container h1, .gradio-container label span { direction: rtl; unicode-bidi: plaintext; text-align: right; }
#om-title h1 { color: #d4af37; text-align: center; margin-bottom: 0; }
#om-go { background: linear-gradient(180deg, #f0d27a, #d4af37); color: #1a1408; font-weight: 700; border: none; }
footer { display: none !important; }
'''


def build():
    import gradio as gr

    def on_go(prompt, refs, size, count):
        try:
            t = time.time()
            new = generate(prompt, refs, size, count)
            note = f'طلعت {len(new)} في {round(time.time() - t)} ثانية.'
        except ValueError as e:
            return gr.update(), counter(), str(e)
        except Exception as e:  # shown on the page: the person at the page has no log to read
            return gr.update(), counter(), f'ما طلعت الصورة: {type(e).__name__}: {str(e)[:200]}'
        return [str(p) for p in reversed(made())], counter(), note

    with gr.Blocks(title='استوديو الصور الخاص') as demo:
        gr.Markdown('# استوديو الصور الخاص', elem_id='om-title')
        gr.Markdown('محرّكك أنت: ما في شركة تحاسبك بالصورة ولا تشوف صورك. اكتب الوصف واضغط «ولّد».')
        prompt = gr.Textbox(label='وصف الصورة', lines=3, rtl=True, elem_id='om-prompt',
                            placeholder='مثال: سيف وميرا في مجلس إماراتي يشربون قهوة، إضاءة دافية (ولو ما ضبط بالعربي اكتبه بالإنجليزي)')
        refs = gr.Gallery(label='صور شخصياتك (اختياري، لين ٤): عشان تبقى الشخصية نفسها في المشهد الجديد', type='filepath',
                          interactive=True, columns=4, height=180, elem_id='om-refs')
        with gr.Row():
            size = gr.Radio(list(SIZES), value='مربّع', label='المقاس', elem_id='om-size')
            count = gr.Slider(1, 4, value=1, step=1, label='كم صورة', elem_id='om-count')
        go = gr.Button('ولّد', elem_id='om-go')
        note = gr.Markdown('', elem_id='om-note')
        count_md = gr.Markdown(counter(), elem_id='om-counter')
        gallery = gr.Gallery(label='صورك (الأحدث أول)', value=[str(p) for p in reversed(made())], columns=3, height=520,
                             elem_id='om-gallery')
        with gr.Row():
            zip_btn = gr.Button('جهّز ملف فيه كل الصور', elem_id='om-zip')
            zip_file = gr.File(label='نزّل كل الصور', elem_id='om-zipfile')
        go.click(on_go, [prompt, refs, size, count], [gallery, count_md, note])
        zip_btn.click(bundle, None, zip_file)
        # the page opened again (the phone after the computer): show what was made so far, not what was there at start
        demo.load(lambda: ([str(p) for p in reversed(made())], counter()), None, [gallery, count_md])
    return demo


def launch(share=True, block=True):
    load()  # the download and the self-test happen before the link is shown: a link that cannot draw is worse than no link
    demo = build()
    demo.queue(max_size=8)
    # allowed_paths: the page shows files from OUT, which is outside the folder the page was started in
    opts = dict(share=share, server_name='0.0.0.0', show_error=True, inline=False, prevent_thread_lock=True,
                allowed_paths=[str(OUT.resolve()), str(OUT.resolve().parent)])
    try:
        demo.launch(css=CSS, **opts)
    except TypeError:  # an older page library takes the style elsewhere: the page works without it
        demo.launch(**opts)
    if share:
        print('\n>>> صفحتك هي الرابط اللي فوق وينتهي بـ gradio.live — افتحه من الجوال أو الكمبيوتر.', flush=True)
    # In a notebook the cell must keep running: a free session that looks idle is shut down, and the page with it.
    while block:
        time.sleep(600)
        print(time.strftime('%H:%M'), 'الاستوديو شغّال،', len(made()), 'صورة لين الحين', flush=True)
    return demo


if __name__ == '__main__':
    launch(share=os.environ.get('OM_IMAGES_SHARE', '1') == '1')
