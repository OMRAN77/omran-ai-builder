"""The owner's private image studio: a scene writer and a painter, both open weights, on GPUs he controls.

The owner (2 Dec 2026): «تبنيلي موضوع الصور خاصه لي انا مش من نانو وgpt … لاتدمج لين ماسوي 30 صوره», and after
the first version (a 4B painter fed his words as typed): «لا تستوي ضعيف الي اريده شي قوي هذا شغل عشؤائي». His
short Arabic idea had come out as a random picture, and he does not want to write long English descriptions.

So two models, as their makers run them together:
  the writer   FLUX 3 Image Klein prompt upsampler (a 9B fine-tune, Apache-2.0): reads the short idea in any
               language, and the reference images if there are any, and writes the full scene in English;
  the painter  FLUX 3 Image Klein (5.6B, 16 steps): draws that scene, with up to four reference images.
No provider is called: the weights are downloaded once and run on the machine this file runs on. Today that is
the free Kaggle pair of T4 cards: the writer in 4-bit on the second card, the painter's parts taking turns on
the first. The same file runs on one bigger card at home.

  python studio.py            the page, with a private link
  OM_IMAGES_FAKE=1 ...        the page with drawn stand-ins instead of the models (tests, no GPU)

Nothing here names a model on the page: the page is his, the names are for whoever reads the code.
"""
import faulthandler
import math
import os
import random
import shutil
import threading
import time
import zipfile
from pathlib import Path

# Card memory in pieces that can grow, so a freed block can be reused for a bigger one (set before the first use of
# the card, which comes later, inside load()).
os.environ.setdefault('PYTORCH_CUDA_ALLOC_CONF', 'expandable_segments:True')

PAINTER = 'black-forest-labs/flux-3-image-klein'      # gated: one "Agree" click on its page, then HF_TOKEN
WRITER = 'black-forest-labs/flux-3-image-klein-pup'
STEPS = 16                          # the distilled painter's own setting
WRITER_TOKENS = 1024                # as the makers' demo: a scene is 100 to 350 words
WRITER_REPEAT = 1.1                 # greedy 4-bit decoding looped on 3 Dec («اللّه آلّه آلّه…» up to the limit)
GOAL = 30                           # the owner's trial: 30 images before anything is merged into the app
OUT = Path(os.environ.get('OM_IMAGES_OUT', '/kaggle/working/om-images' if Path('/kaggle/working').exists() else 'om-images-out'))
FAKE = os.environ.get('OM_IMAGES_FAKE') == '1'
SIZES = {                           # label -> (width, height); multiples of 16, about one megapixel
    'مربّع': (1024, 1024),
    'طولي (جوال)': (768, 1344),
    'عرضي': (1344, 768),
}
MAX_REFS = 4
# What the painter sees of each reference: every reference adds its own tokens to every step, and a 16 GB card
# pays for them in minutes. The writer gets the originals and sizes them itself.
REF_PIXELS = {1: 768 * 768, 2: 640 * 640, 3: 512 * 512, 4: 512 * 512}
TEST_IDEA = 'صقر على يد رجل في الصحراء وقت الغروب'    # the self-test asks in Arabic, as the owner does
TEST_EDIT = 'نفس الصقر واقف على سور قديم'
ACCESS_HELP = (
    'NO ACCESS to the model files yet. Two steps, once:\n'
    f'  1) open https://huggingface.co/{PAINTER} signed in, and press "Agree".\n'
    '  2) here in Kaggle: Add-ons > Secrets > switch HF_TOKEN on for this notebook.\n'
    'Then Run All again.\n'
    'ما في صلاحية على ملفات النموذج: اضغط Agree في صفحته بحسابك، وفعّل السر HF_TOKEN من Add-ons ← Secrets، ثم Run All.'
)

# The owner's first run of this version ended after one line, with no error: the machine killed the process (the
# usual cause is main memory running out), which leaves nothing on the page. So every step goes to a file that
# outlives the process, with the memory in use every few seconds, and the next run says where the last one stopped.
STEPS_LOG = OUT.parent / 'om-steps.log'
CRASH_LOG = OUT.parent / 'om-crash.log'
_crash_file = None

_pipe = None        # the painter
_mode = ''
_writer = None      # (model, processor)
_reader = None      # the painter's text reader (model, processor), on the writer's card
_last_read = None   # (all numbers finite, the largest) of the reader's last reading, for the self-test's report
_hooks = []         # the image network and the decoder take turns on one card; these put a part back in main memory
READER_LAYERS = (4, 8, 12, 16, 20, 24, 28, 32)   # the makers' defaults for the distilled painter
READER_PAD = 80
_scene = ''         # the last scene the writer wrote, for the page


def looks_empty(image):
    """A black or flat frame: what a half-precision overflow gives instead of a picture."""
    small = image.convert('L').resize((32, 32))
    px = list(small.getdata())
    mean = sum(px) / len(px)
    spread = (sum((p - mean) ** 2 for p in px) / len(px)) ** 0.5
    return mean < 6 or spread < 3


def looks_like_scene(text):
    """What the writer must give back: English prose of some length, not an echo, an apology or noise."""
    text = (text or '').strip()
    if len(text.split()) < 30:
        return False
    return sum(c.isascii() for c in text) / len(text) > 0.9


def precisions():
    """The order to try. bfloat16 is the painter's own precision, but only newer cards compute it natively; the
    free Kaggle card (T4) emulates it, slowly. There half precision goes first; the painter keeps its
    overflow-prone parts (the attention norms, the decoder) in full precision by itself."""
    import torch
    try:
        native = torch.cuda.is_bf16_supported(including_emulation=False)
    except TypeError:  # an older torch: no such argument
        native = torch.cuda.get_device_capability()[0] >= 8
    return ('bfloat16', 'float16') if native else ('float16', 'bfloat16')


OLD_MODEL_CACHE = 'models--black-forest-labs--FLUX.2-klein-4B'   # the first version's 16 GB, unused now


def pick_cache(need_gb=45):
    """About 40 GB of weights: send them to the roomiest disk of the machine. Must run before the hub library
    is imported, which is when it reads HF_HOME."""
    if not Path('/kaggle').exists():
        return
    for old in Path.home().glob(f'.cache/huggingface/hub/{OLD_MODEL_CACHE}'):  # a session that ran the first version
        shutil.rmtree(old, ignore_errors=True)
        print('removed the first version\'s model files (16 GB) to make room', flush=True)
    if os.environ.get('HF_HOME'):
        return
    places = [p for p in ('/kaggle/temp', '/tmp', str(Path.home() / '.cache')) if Path(p).exists()]
    if not places:
        return
    best = max(places, key=lambda p: shutil.disk_usage(p).free)
    free = shutil.disk_usage(best).free / 1e9
    os.environ['HF_HOME'] = str(Path(best) / 'hf')
    print(f'model files go to {best} ({round(free)} GB free' + ('' if free >= need_gb else f', about {need_gb} needed: may run short') + ')', flush=True)


TOKEN_SCOPE_HELP = (
    'The token is attached but may not open gated files. If you already pressed "Agree": on huggingface.co > '
    'Settings > Access Tokens, edit this token and tick "Read access to contents of all public gated repos you can '
    'access" (or make a new token of type Read and put it in the HF_TOKEN secret).\n'
    'التوكن موجود بس يمكن ما يفتح الملفات المقفلة: لو ضغطت Agree، عدّل التوكن من صفحة Access Tokens المذكورة فوق وفعّل خيار الوصول للمستودعات المقفلة، أو سوّ توكن جديد نوعه Read.'
)


def agree_help(who):
    """The hub knows the token, but its account has not pressed Agree: name that account."""
    account = f'the account "{who}"' if who else 'the account the token belongs to'
    return (
        f'The token works, but {account} has not accepted the licence yet:\n'
        f'  open https://huggingface.co/{PAINTER} signed in as {account}, and press "Agree". Then Run All again.\n'
        'التوكن شغّال بس حسابه ما وافق على الرخصة: افتح صفحة الرسّام بنفس الحساب واضغط Agree، ثم Run All.'
    )


WAIT_HELP = (
    'You asked for access and the request is waiting for the model owners. Nothing to change here: Run All again '
    'once the page says access is granted.\n'
    'طلبك ينتظر موافقة أصحاب النموذج: لا تغيّر شي، وشغّل Run All لمّا تقول الصفحة إن الوصول انعطى.'
)


def hub_reason(error):
    """The hub's own sentence: where it says which step is missing (cut off at 200 characters before)."""
    lines = [line.strip() for line in str(error).splitlines() if line.strip() and 'Request ID' not in line]
    return ' '.join(lines)[-400:]


def access_help(status, has_token, reason='', who=None):
    """Which of the owner's steps is missing, from what the hub answered."""
    reason = reason.lower()
    if not has_token or status == 401:
        return ACCESS_HELP
    if 'fine-grained' in reason:
        return TOKEN_SCOPE_HELP
    if 'awaiting a review' in reason:
        return WAIT_HELP
    if 'not in the authorized list' in reason or 'ask for access' in reason:
        return agree_help(who)
    if status == 403:
        return ACCESS_HELP + '\n' + TOKEN_SCOPE_HELP
    return ACCESS_HELP


def token_owner():
    """The account name behind HF_TOKEN (a name, never the token), or None."""
    try:
        from huggingface_hub import whoami
        return whoami().get('name')
    except Exception as e:
        print(f'could not read the token account: {type(e).__name__}', flush=True)
        return None


def check_access():
    """The painter's files sit behind a licence click: fail in seconds with the missing step, not after 20 GB."""
    from huggingface_hub import hf_hub_download
    try:
        hf_hub_download(PAINTER, 'vae/config.json')
    except Exception as e:
        status = getattr(getattr(e, 'response', None), 'status_code', None)
        has_token = bool(os.environ.get('HF_TOKEN'))
        who = token_owner() if has_token else None
        reason = hub_reason(e)
        help_text = access_help(status, has_token, reason, who)
        raise RuntimeError(f'{help_text}\n(token account: {who or "none"}; {type(e).__name__} {status}: {reason})') from None


def _free_gpu():
    import gc
    import torch
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()


def load_writer(device, compute):
    """The scene writer on its own card, in 4-bit: 19 GB as published, about 8 this way, which leaves a 16 GB
    card room to read reference images. No fallback that spills into main memory: the painter needs that
    memory, and a machine that runs out of it dies without a word."""
    import torch
    from transformers import AutoProcessor, BitsAndBytesConfig, Qwen3_5ForConditionalGeneration
    processor = AutoProcessor.from_pretrained(WRITER)
    quant = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type='nf4', bnb_4bit_use_double_quant=True,
                               bnb_4bit_compute_dtype=getattr(torch, compute))
    # dtype too: the parts 4-bit leaves alone (embeddings, norms, output layer) must compute in the same precision.
    # The card by name, not number: the library's kernel step reads `.type` off it, and a bare 1 has none
    # (AttributeError 'int' object has no attribute 'type', on Kaggle 2 Dec, after the weights had loaded).
    model = Qwen3_5ForConditionalGeneration.from_pretrained(WRITER, quantization_config=quant, dtype=getattr(torch, compute),
                                                            device_map={'': f'cuda:{device}'})
    # The makers' generate() passes only the length and greedy decoding; the rest comes from here. Without a
    # penalty the 4-bit writer once repeated one word until its 1024-token limit (8 minutes, and a picture of it).
    model.generation_config.repetition_penalty = WRITER_REPEAT
    return model.eval(), processor


def canvas_line(width, height):
    """The writer composes for the canvas when told its shape; a square needs no line."""
    if width == height:
        return ''
    g = math.gcd(width, height)
    return f'TARGET CANVAS: {width // g}:{height // g}\n'


def write_scene(idea, images=(), size=None):
    """The short idea (any language) and the reference images -> the full scene, in English, that the painter
    is trained on. The makers' own function, system prompts and decoding; only the card it runs on is ours."""
    if FAKE:
        return f'SCENE ({len(images)} refs): ' + canvas_line(*(size or (1, 1))).strip() + ' ' + idea
    from diffusers.modular_pipelines.flux3.prompt_upsampler import prepare_references, upsample_prompt
    model, processor = _writer
    if images:
        return tidy_scene(upsample_prompt(model, processor, request=idea, images=prepare_references(list(images)), max_new_tokens=WRITER_TOKENS))
    return tidy_scene(upsample_prompt(model, processor, request=canvas_line(*(size or (1, 1))) + idea, max_new_tokens=WRITER_TOKENS))


ARABIC_LETTERS = r'[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]+'
QUOTES = '"\'«»“”‘’'


def tidy_scene(scene):
    """The writer's scene as the painter should read it. No Arabic letters: the painter draws them as shapes (and
    reversed), and the owner's words go on afterwards. No runaway repeats: on 3 Dec the writer wrote «اللّه آلّه آلّه…»
    until its limit and the painter filled the picture with those shapes. A run of the same 1 to 8 words three times
    or more is kept once."""
    import re
    scene = re.sub(ARABIC_LETTERS, ' ', scene)
    scene = re.sub(f'[{QUOTES}]\\s*[{QUOTES}]', ' ', scene)          # quotes the Arabic stood in
    scene = re.sub(r'\s+', ' ', scene).strip() + ' '
    scene = re.sub(r'((?:\S+\s+){1,8}?)\1{2,}', r'\1', scene, flags=re.I)
    return re.sub(r'\s+([,.;:])', r'\1', scene).strip()


def assemble(text_encoder, processor, vae, transformer, device=None):
    """The painter from its four parts, as the makers' demo builds it, except the text reader: it stays where it was
    loaded (the writer's card) and read_scene() hands its reading to the pipeline. On a card (`device`) the image
    network and the decoder take turns, each put back in main memory by the next."""
    global _reader
    import torch
    from diffusers.modular_pipelines import Flux3DistilledAutoBlocks
    keep = tuple(getattr(transformer, '_keep_in_fp32_modules', None) or ())
    for name, module in transformer.named_modules():
        if name.split('.')[-1] in keep:
            module.to(torch.float32)
    blocks = Flux3DistilledAutoBlocks()
    blocks.sub_blocks.pop('prompt_upsampler')  # the scene is written once per request by write_scene(), on the other card
    blocks.sub_blocks.pop('text_encoder')      # read by read_scene() on the reader's own card
    pipe = blocks.init_pipeline()
    pipe.update_components(vae=vae, transformer=transformer)
    _reader = (text_encoder.eval(), processor)
    del _hooks[:]
    if device is not None:
        from accelerate import cpu_offload_with_hook
        hook = None
        for part in (transformer, vae):
            _, hook = cpu_offload_with_hook(part, f'cuda:{device}', prev_module_hook=hook)
            _hooks.append(hook)
    return pipe


def read_scene(scene, device, dtype):
    """The written scene as the painter's text reader reads it (in full precision, on its own card), moved to the
    card that draws. Half precision ends at 65504: numbers past it are clipped there instead of becoming infinite,
    which the image network turns into a black frame (Kaggle, 2 Dec: "empty frame from text" in float16)."""
    global _last_read
    import torch
    from diffusers.modular_pipelines.flux3.encoders import Flux3DistilledTextEncoderStep
    model, processor = _reader
    embeds = Flux3DistilledTextEncoderStep._get_qwen3_vl_prompt_embeds(
        text_encoder=model, tokenizer=processor, prompt=scene, device=model.device,
        pad_multiple=READER_PAD, hidden_states_layers=READER_LAYERS)
    finite = torch.isfinite(embeds)
    _last_read = (bool(finite.all()), float(embeds[finite].abs().max()) if finite.any() else 0.0)
    if not _last_read[0]:
        raise RuntimeError(f'the text reader gave infinite or undefined numbers ({read_note()})')
    if dtype == torch.float16:
        embeds = embeds.clamp(-65504, 65504)
    return embeds.to(device=device, dtype=dtype)


LIGHT_ON = {'cuda'}   # where bfloat16 attention goes through half precision (the test adds 'cpu')


def light_attention():
    """On cards before the A100 generation (the T4 among them) the light attention kernels exist for half and full
    precision only, so bfloat16 attention builds the whole table instead: 1.5 to 1.7 GB more at 1024 px, past what
    the card had left (Kaggle, 2 Dec: "Tried to allocate 1.74 GiB" inside scaled_dot_product_attention). There,
    bfloat16 attention runs in half precision and comes back. The queries and keys reach it normalized (small),
    and the values are clipped to half precision's range."""
    import torch
    import torch.nn.functional as F
    if getattr(F.scaled_dot_product_attention, 'om_light', False):
        return
    original = F.scaled_dot_product_attention

    def attention(query, key, value, attn_mask=None, dropout_p=0.0, is_causal=False, scale=None, enable_gqa=False):
        if query.dtype == torch.bfloat16 and query.device.type in LIGHT_ON:
            def half(x):
                return x.clamp(-65504, 65504).half()
            if attn_mask is not None and attn_mask.is_floating_point():
                attn_mask = half(attn_mask)
            out = original(half(query), half(key), half(value), attn_mask=attn_mask, dropout_p=dropout_p,
                           is_causal=is_causal, scale=scale, enable_gqa=enable_gqa)
            return out.to(torch.bfloat16)
        return original(query, key, value, attn_mask=attn_mask, dropout_p=dropout_p, is_causal=is_causal,
                        scale=scale, enable_gqa=enable_gqa)

    attention.om_light = True
    F.scaled_dot_product_attention = attention


def read_note():
    """The reader's last reading in a few words, for a failed test."""
    if _last_read is None:
        return 'nothing read yet'
    ok, largest = _last_read
    return f"{'all finite' if ok else 'NOT all finite'}, largest {largest:.0f}"


def trim():
    """Hand freed main memory back to the machine (Linux keeps some of it inside the process otherwise)."""
    import ctypes
    import gc
    gc.collect()
    try:
        ctypes.CDLL('libc.so.6').malloc_trim(0)
    except OSError:  # not Linux: nothing to hand back this way
        pass


M_MMAP_THRESHOLD = -3      # glibc's mallopt() option number
BIG_BLOCK = 1 << 20        # 1 MB


def blocks_straight_back():
    """Every block of 1 MB or more taken from the machine directly and given back the moment it is freed. Each
    image moves the 11 GB image network to the card and back to main memory; Linux by default serves blocks up to
    32 MB from the process's own pool and keeps them there, so the pool grew by image until the machine ran out
    (Kaggle, 3 Dec: "tried to allocate more memory than is available. It has restarted." after the second image)."""
    import ctypes
    try:
        return bool(ctypes.CDLL('libc.so.6').mallopt(M_MMAP_THRESHOLD, BIG_BLOCK))
    except OSError:  # not Linux
        return False


SAFETENSOR_TYPES = {'BF16': 'bfloat16', 'F16': 'float16', 'F32': 'float32', 'F64': 'float64', 'I64': 'int64',
                    'I32': 'int32', 'I16': 'int16', 'I8': 'int8', 'U8': 'uint8', 'BOOL': 'bool'}


def read_tensors(file):
    """Every tensor of a .safetensors file, read with plain reads into memory of its own: no mapping of the whole
    file, so nothing but the tensor in hand is held. The file's pages are dropped from the cache when it is done."""
    import json
    import struct
    import torch
    with open(file, 'rb', buffering=0) as f:
        size = struct.unpack('<Q', f.read(8))[0]
        header = json.loads(f.read(size))
        header.pop('__metadata__', None)
        start = 8 + size
        for name, info in sorted(header.items(), key=lambda item: item[1]['data_offsets'][0]):
            a, b = info['data_offsets']
            buf = torch.empty(b - a, dtype=torch.uint8)
            view, got = memoryview(buf.numpy()), 0
            f.seek(start + a)
            while got < b - a:
                n = f.readinto(view[got:])
                if not n:
                    raise RuntimeError(f'{Path(file).name} ends inside {name}')
                got += n
            yield name, buf.view(getattr(torch, SAFETENSOR_TYPES[info['dtype']])).reshape(info['shape'])
        try:
            os.posix_fadvise(f.fileno(), 0, 0, os.POSIX_FADV_DONTNEED)
        except (AttributeError, OSError):  # not Linux: the cache is the machine's business
            pass


def lean_load(cls, folder, dtype):
    """The image network one tensor at a time. On Kaggle (2 Dec) the machine (31 GB) was killed the moment the
    painter started loading into main memory, after 20 GB of files: the libraries' loaders map whole files and
    convert beside them. This way the peak is the weights plus one tensor, whatever the machine counts."""
    import torch
    from accelerate import init_empty_weights
    from accelerate.utils import set_module_tensor_to_device
    folder = Path(folder)
    with init_empty_weights():
        model = cls.from_config(cls.load_config(folder))
    keep = set(getattr(model, '_keep_in_fp32_modules', None) or ())
    files = sorted(folder.glob('*.safetensors'))
    if not files:
        raise RuntimeError(f'no weights in {folder}')
    for file in files:
        for name, tensor in read_tensors(file):
            want = torch.float32 if keep & set(name.split('.')) else dtype
            # dtype given: left out, the helper first converts to the empty model's float32 (twice the size)
            set_module_tensor_to_device(model, name, 'cpu', value=tensor, dtype=want)
            del tensor
        trim()
    left = [n for n, p in model.named_parameters() if p.device.type == 'meta']
    if left:
        raise RuntimeError(f'{len(left)} weights are not in the files, the first: {left[0]}')
    return model.eval()


def load_reader(device):
    """The painter's text reader in 4-bit on the writer's card: in main memory it was 9 GB more beside the 11 GB
    image network, on a machine that died loading them. 4-bit is how the makers' own guide fits this family's text
    reader on home cards; its weights load straight onto the card, as the writer's did. It computes in full
    precision whatever the painter uses: in half precision its numbers overflowed into a black frame, and the
    T4 only imitates bfloat16, slowly. About 4 GB on that card this way (2.3 in half precision)."""
    import torch
    from transformers import AutoProcessor, BitsAndBytesConfig, Qwen3VLForConditionalGeneration
    quant = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type='nf4', bnb_4bit_use_double_quant=True,
                               bnb_4bit_compute_dtype=torch.float32)
    model = Qwen3VLForConditionalGeneration.from_pretrained(PAINTER, subfolder='text_encoder', quantization_config=quant,
                                                            dtype=torch.float32, device_map={'': f'cuda:{device}'})
    return model.eval(), AutoProcessor.from_pretrained(PAINTER, subfolder='text_encoder')


def guard_half(transformer):
    """Half precision ends at 65504. On the T4 the painter's image network passed it and drew a black frame while the
    text reader's numbers were all finite (2 Dec: "empty frame (the reader: all finite, largest 11549)"), so the
    overflow is inside the network. Every linear layer's input and output are kept in range there: an infinite
    number becomes the largest one, an undefined one zero, as the network's makers already do at each block's end."""
    import torch

    def keep(x):
        return torch.nan_to_num(x, nan=0.0, posinf=65504.0, neginf=-65504.0)

    def before(module, args):
        if args and torch.is_tensor(args[0]) and args[0].dtype == torch.float16:
            return (keep(args[0]),) + tuple(args[1:])

    def after(module, args, out):
        if torch.is_tensor(out) and out.dtype == torch.float16:
            return keep(out)

    for module in transformer.modules():
        if isinstance(module, torch.nn.Linear):
            module.register_forward_pre_hook(before)
            module.register_forward_hook(after)


def first_overflow(pipe, scene):
    """Where half precision still gives out: two small steps at full size with every part of the image network
    watched -> the first part whose output is not all finite."""
    import torch
    seen, handles = [], []

    def watcher(name):
        def look(module, args, out):
            if not seen and torch.is_tensor(out) and out.is_floating_point() and not torch.isfinite(out).all():
                seen.append(f'{name} ({type(module).__name__})')
        return look
    for name, module in pipe.components['transformer'].named_modules():
        if name:
            handles.append(module.register_forward_hook(watcher(name)))
    try:
        draw(pipe, scene, *SIZES['مربّع'], 1, steps=2)
    except Exception as e:  # the step itself failing is an answer too
        seen.append(f'the step failed: {type(e).__name__}: {str(e)[:160]}')
    finally:
        for handle in handles:
            handle.remove()
    return seen[0] if seen else 'every part of the image network stayed finite: the cause is after it (scheduler or decoder)'


def load_painter(mode, device=0, reader_device=1):
    import torch
    from diffusers import AutoencoderKLFlux2, Flux3Transformer2DModel
    from huggingface_hub import snapshot_download
    dtype = getattr(torch, mode)
    text_encoder, processor = load_reader(reader_device)
    say(f'  text reader on card {reader_device} | {usage()}')
    root = Path(snapshot_download(PAINTER, allow_patterns=['transformer/*']))
    transformer = lean_load(Flux3Transformer2DModel, root / 'transformer', dtype)
    if dtype == torch.float16:
        guard_half(transformer)
    say(f'  image network in main memory | {usage()}')
    vae = AutoencoderKLFlux2.from_pretrained(PAINTER, subfolder='vae', torch_dtype=torch.float32)
    return assemble(text_encoder, processor, vae.eval(), transformer, device)


def rest():
    """Every part of the painter back in main memory: after a failed drawing the card must be empty again,
    or the next request finds no room."""
    for hook in _hooks:
        try:
            hook.offload()
        except Exception as e:  # nothing to put back
            print(f'could not move a part off the card: {type(e).__name__} {str(e)[:120]}', flush=True)
    _free_gpu()


def shrink(image, budget):
    """A reference image no bigger than `budget` pixels, sides in multiples of 16."""
    image = image.convert('RGB')
    scale = min(1.0, (budget / (image.width * image.height)) ** 0.5)
    w, h = max(16, int(image.width * scale) // 16 * 16), max(16, int(image.height * scale) // 16 * 16)
    return image if (w, h) == image.size else image.resize((w, h))


def draw(pipe, scene, width, height, seed, refs=None, steps=None):
    """One image from a written scene."""
    import torch
    kinds = {p.dtype for p in pipe.components['transformer'].parameters()} - {torch.float32}
    with torch.no_grad():
        embeds = read_scene(scene, pipe._execution_device, kinds.pop() if kinds else torch.float32)
    kwargs = dict(prompt_embeds=embeds, height=height, width=width, num_inference_steps=steps or STEPS,
                  generator=torch.Generator().manual_seed(seed), output='images')
    if refs:
        kwargs['image'] = [shrink(r, REF_PIXELS[min(len(refs), MAX_REFS)]) for r in refs]
    try:
        with torch.no_grad():
            return pipe(**kwargs)[0]
    except Exception:
        rest()
        raise
    finally:
        trim()   # what the move back from the card freed goes back to the machine before the next image


def self_test(pipe, scene):
    """Both things the page does: a full-size picture from a written scene, and that picture as a reference with
    the writer reading it. Raises when either fails or comes out empty, so the link is never shown over
    models that cannot draw. Returns the seconds each took."""
    # the page's own full size first: at 512 px the T4 passed in bfloat16 and then ran out of card memory on the
    # owner's first 1024 px image (2 Dec), since its light attention exists in half precision only there
    t = time.time()
    first = draw(pipe, scene, *SIZES['مربّع'], 1)
    if looks_empty(first):
        raise RuntimeError(f'empty frame from text (the reader: {read_note()})')
    a = time.time() - t
    t = time.time()
    edit = write_scene(TEST_EDIT, [first])
    second = draw(pipe, edit, 512, 512, 2, [first])
    if looks_empty(second):
        raise RuntimeError(f'empty frame from a reference image (the reader: {read_note()})')
    return round(a), round(time.time() - t)


def memory_line():
    import torch
    parts = []
    for i in range(torch.cuda.device_count()):
        free, total = torch.cuda.mem_get_info(i)
        parts.append(f'card {i}: {round((total - free) / 2 ** 30, 1)} of {round(total / 2 ** 30, 1)} GB used')
    return ', '.join(parts)


def ram_line(meminfo='/proc/meminfo'):
    """Main memory in use, from the kernel's own count: what runs out when a process is killed without a word."""
    try:
        info = dict(line.split(':', 1) for line in Path(meminfo).read_text().splitlines() if ':' in line)
        total = int(info['MemTotal'].split()[0]) / 2 ** 20
        free = int(info['MemAvailable'].split()[0]) / 2 ** 20
        return f'RAM {round(total - free, 1)} of {round(total, 1)} GB used'
    except (OSError, KeyError, ValueError):  # not Linux: no such count, and no line
        return ''


def usage():
    parts = [ram_line()]
    try:
        parts.append(memory_line())
    except Exception as e:  # no card visible (a test run): memory of the machine only
        parts.append(f'no cards ({type(e).__name__})')
    return ' | '.join(p for p in parts if p)


def say(message):
    """A line on the page and in the steps file, which survives the process."""
    print(message, flush=True)
    try:
        with open(STEPS_LOG, 'a', encoding='utf-8') as f:
            f.write(time.strftime('%H:%M:%S ') + message + '\n')
    except OSError as e:  # a read-only folder: the page still has the line
        print(f'(steps file not written: {e})', flush=True)


class watch:
    """A long step, said when it starts and ends, with the memory in use every `every` seconds in between."""

    def __init__(self, label, every=15):
        self.label, self.every = label, every

    def __enter__(self):
        self.t, self.stop = time.time(), threading.Event()
        say(f'{self.label}... | {usage()}')

        def tick():
            while not self.stop.wait(self.every):
                say(f'  {self.label}: {round(time.time() - self.t)} s | {usage()}')
        threading.Thread(target=tick, daemon=True).start()
        return self

    def __exit__(self, kind, error, trace):
        self.stop.set()
        state = 'done' if kind is None else f'FAILED ({kind.__name__})'
        say(f'{self.label}: {state} in {round(time.time() - self.t)} s | {usage()}')
        return False


def previous_run():
    """What the last run in this session left behind, when it did not reach MODEL READY: its last steps and, if
    the process crashed in native code, where. Then a fresh start for both files."""
    global _crash_file
    lines = STEPS_LOG.read_text(encoding='utf-8').splitlines() if STEPS_LOG.exists() else []
    crash = CRASH_LOG.read_text(encoding='utf-8', errors='replace').strip() if CRASH_LOG.exists() else ''
    if lines and not any('MODEL READY' in line for line in lines):
        print('THE PREVIOUS RUN STOPPED HERE (its last steps):\n  ' + '\n  '.join(lines[-8:]), flush=True)
        if crash:
            print('and it crashed in native code:\n' + crash[-1500:], flush=True)
        if 'downloading' in lines[-1] and ': done' not in lines[-1]:
            # it died downloading: this time the plain download, which streams to disk, instead of the faster
            # chunked one, which holds parts in memory. Read by the hub library when it is first imported, after this.
            os.environ['HF_HUB_DISABLE_XET'] = '1'
            print('it died while downloading: this run downloads the plain way (slower, lighter on memory)', flush=True)
    STEPS_LOG.parent.mkdir(parents=True, exist_ok=True)
    STEPS_LOG.write_text('', encoding='utf-8')
    _crash_file = open(CRASH_LOG, 'w', encoding='utf-8')  # kept open: the handler writes to it when the process dies
    faulthandler.enable(file=_crash_file)
    return lines, crash


def load():
    """The writer, then the painter in the first precision that passes the self-test on this card."""
    global _pipe, _mode, _writer, _reader
    if _pipe is not None:
        return _pipe
    if FAKE:
        _pipe, _mode, _writer = 'fake', 'fake', 'fake'
        return _pipe
    pick_cache()
    previous_run()
    say(f'big blocks straight back to the machine: {blocks_straight_back()}')
    import torch
    cards = torch.cuda.device_count()
    if any(torch.cuda.get_device_capability(i)[0] < 8 for i in range(cards)):
        light_attention()
    say(f'start | {usage()}')
    if cards < 2:
        raise RuntimeError(f'this needs two cards and found {cards}: Settings > Accelerator > GPU T4 x2. (كرتين: اختر GPU T4 x2)')
    with watch('checking access to the painter files'):
        check_access()
    from huggingface_hub import snapshot_download
    with watch('downloading the scene writer (19 GB)'):
        snapshot_download(WRITER)

    scene = ''
    for compute in precisions():   # the same card question for the writer: its first precision that writes a scene
        with watch(f'loading the scene writer in 4-bit ({compute}) on card {cards - 1}'):
            _writer = load_writer(cards - 1, compute)
        t = time.time()
        with watch('the scene writer writes a test scene from an Arabic idea'):
            scene = write_scene(TEST_IDEA)
        if looks_like_scene(scene):
            break
        say(f'{compute} writer did not write a scene here. It answered: {scene[:200]!r}')
        _writer = None
        _free_gpu()
    if _writer is None:
        raise RuntimeError('the scene writer could not write a scene on this card')
    say(f'SCENE WRITER READY: {len(scene.split())} words in {round(time.time() - t)} s from an Arabic idea:\n  {scene[:260]}...')

    with watch('downloading the painter (20 GB)'):
        snapshot_download(PAINTER, allow_patterns=['*.json', '*.txt', '*.jinja', 'text_encoder/*', 'transformer/*', 'vae/*'])
    last = None
    for mode in precisions():
        pipe = None
        try:
            with watch(f'loading the painter ({mode}): its text reader onto card {cards - 1}, its image network into main memory'):
                pipe = load_painter(mode, 0, cards - 1)
            with watch('drawing two test images (full size from text, 512 px with a reference)'):
                a, b = self_test(pipe, scene)
            _pipe, _mode = pipe, mode
            say(f'MODEL READY ({mode}): test image from text {a} s, with a reference {b} s ({SIZES["مربّع"][0]} px, then 512 px, {STEPS} steps) | {usage()}')
            return _pipe
        except Exception as e:  # the next precision
            # words, not the error: its traceback would keep this try's parts (the reader's 3 GB on the card) alive
            last = f'{type(e).__name__}: {str(e)[:300]}'
            say(f'{mode} did not work here: {last}')
            if pipe is not None and mode == 'float16' and 'empty frame' in last:
                rest()
                with watch('finding where half precision gives out'):
                    say(f'  half precision gives out at: {first_overflow(pipe, scene)}')
            rest()
            del _hooks[:]
            del pipe
            _reader = None
            _free_gpu()
    raise RuntimeError(f'the painter could not draw on this card: {last}')


def _fake(scene, width, height, seed, refs):
    """A drawn card with the request on it, so the page can be tested with no GPU."""
    from PIL import Image, ImageDraw
    rnd = random.Random(seed)
    img = Image.new('RGB', (width, height), (rnd.randrange(40, 200), rnd.randrange(40, 200), rnd.randrange(40, 200)))
    d = ImageDraw.Draw(img)
    d.rectangle([40, 40, width - 40, height - 40], outline=(255, 255, 255), width=6)
    d.text((70, 70), f'{width}x{height} seed {seed} refs {len(refs)}', fill=(255, 255, 255))
    d.text((70, 110), scene[:60].encode('ascii', 'replace').decode(), fill=(255, 255, 255))
    return img


# Words on the picture. The painter draws Arabic letters as shapes: on 2 Dec its «دعاء الجمعة» came out reversed with
# made-up lines under it (the owner: «الخط مقلوب»). So the painter is told to leave writing out, and the owner's words
# are set afterwards in a real Arabic typeface, which never reverses a letter.
FONTS = {   # name on the page -> typeface (both SIL Open Font License)
    'نسخ': 'https://github.com/google/fonts/raw/main/ofl/scheherazadenew/ScheherazadeNew-Bold.ttf',   # Amiri left its marks high
    'حديث': 'https://github.com/google/fonts/raw/main/ofl/tajawal/Tajawal-ExtraBold.ttf',
}
PLACES = ('فوق', 'تحت')
NO_WRITING = 'مهم: بدون أي كتابة أو حروف أو خطّ في الصورة نفسها.'
NO_WRITING_SCENE = 'The image itself contains no text, no letters, no calligraphy and no writing of any kind.'
ROOM = {'فوق': 'واترك أعلى الصورة هادئًا وبسيطًا لعنوان يُضاف بعدين.',
        'تحت': 'واترك أسفل الصورة هادئًا وبسيطًا لعنوان يُضاف بعدين.'}
INK = (248, 231, 176)        # warm gold-white
INK_EDGE = (28, 20, 6)


def font_file(style):
    """The typeface's file, fetched once."""
    import tempfile
    import urllib.request
    url = FONTS.get(style, FONTS['نسخ'])
    path = Path(os.environ.get('OM_IMAGES_FONTS', Path(tempfile.gettempdir()) / 'om-fonts')) / url.rsplit('/', 1)[1]
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(url, path)
    return path


def text_tools():
    """HarfBuzz places every letter and vowel mark, FreeType draws them. The image library alone (without its
    optional shaper, missing on the owner's machine and maybe on Kaggle) left the marks beside their letters and
    showed boxes for the modern typeface (2 Dec). Installed on first use."""
    try:
        import freetype
        import uharfbuzz
    except ImportError:
        import subprocess
        import sys
        subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'uharfbuzz', 'freetype-py'], check=True)
        import freetype
        import uharfbuzz
    return uharfbuzz, freetype


LEFT_TO_RIGHT = r"[0-9٠-٩۰-۹]+(?:[.,:/٫٬][0-9٠-٩۰-۹]+)*|[A-Za-z](?:[A-Za-z0-9 .'&-]*[A-Za-z0-9])?"


def runs(text):
    """The line cut into runs that keep their own direction, in display order from the left: [(text, 'rtl'|'ltr')].
    Numbers and Latin words read left to right inside Arabic (a whole line shaped right to left showed «٥٤» as «٤٥»,
    2 Dec); a line whose first letter is Latin reads left to right as a whole."""
    import re
    pieces, at = [], 0
    for hit in re.finditer(LEFT_TO_RIGHT, text):
        if hit.start() > at:
            pieces.append((text[at:hit.start()], 'rtl'))
        pieces.append((hit.group(0), 'ltr'))
        at = hit.end()
    if at < len(text):
        pieces.append((text[at:], 'rtl'))
    letters = re.search(r'[A-Za-z؀-ۿ]', text)
    right_to_left = not (letters and letters.group(0).isascii())
    return list(reversed(pieces)) if right_to_left else pieces


def shape(text, path, size):
    """The line's glyphs in display order with their places, in pixels: [(glyph, x, y_up)], and its width."""
    hb, _ = text_tools()
    font = hb.Font(hb.Face(hb.Blob.from_file_path(str(path))))
    font.scale = (size * 64, size * 64)          # positions in 1/64 px, the em being `size` px
    placed, x = [], 0.0
    for piece, direction in runs(text):
        buf = hb.Buffer()
        buf.add_str(piece)
        buf.direction = direction
        buf.guess_segment_properties()           # script and language; the result comes in display order
        hb.shape(font, buf, {})
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            placed.append((info.codepoint, x + pos.x_offset / 64, pos.y_offset / 64))
            x += pos.x_advance / 64
    return placed, x


def ink_line(text, path, size):
    """One line as an 8-bit mask (255 = ink), and where its baseline sits from the mask's top."""
    from PIL import Image, ImageChops
    _, ft = text_tools()
    placed, width = shape(text, path, size)
    face = ft.Face(str(path))
    face.set_pixel_sizes(0, size)
    up, down, pad = int(size * 1.2), int(size * 0.6), size // 2   # room for the marks above and below the letters
    mask = Image.new('L', (int(width) + 2 * pad, up + down))
    for glyph, x, y in placed:
        face.load_glyph(glyph, ft.FT_LOAD_DEFAULT)
        face.glyph.render(ft.FT_RENDER_MODE_NORMAL)
        bitmap = face.glyph.bitmap
        if not (bitmap.width and bitmap.rows):
            continue
        piece = Image.frombytes('L', (bitmap.width, bitmap.rows), bytes(bitmap.buffer), 'raw', 'L', bitmap.pitch)
        left = int(round(pad + x + face.glyph.bitmap_left))
        top = int(round(up - y - face.glyph.bitmap_top))
        under = mask.crop((left, top, left + bitmap.width, top + bitmap.rows))
        mask.paste(ImageChops.lighter(under, piece), (left, top))
    return mask, up


def write_words(image, words, place='فوق', style='نسخ'):
    """The owner's words on the picture: the first line as the title, the others smaller, each wrapped to the width,
    all shrunk together to fit a third of the height, on a soft dark band from the edge so they read on any scene."""
    from PIL import Image, ImageFilter
    lines = [line.strip() for line in (words or '').splitlines() if line.strip()]
    if not lines:
        return image
    picture = image.convert('RGB')
    width, height = picture.size
    path = font_file(style)

    def lay_out(scale):
        rows = []
        for i, line in enumerate(lines):
            size = max(14, int(min(width, height) * (0.105 if i == 0 else 0.055) * scale))   # a tall picture: by its width
            row = []
            for word in line.split():
                if row and shape(' '.join(row + [word]), path, size)[1] > width * 0.88:
                    rows.append((' '.join(row), size))
                    row = []
                row.append(word)
            rows.append((' '.join(row), size))
        return rows, sum(int(size * 1.5) for _, size in rows) - int(rows[-1][1] * 0.5)

    scale = 1.0
    rows, block = lay_out(scale)
    while block > height * 0.34 and scale > 0.3:
        scale *= 0.9
        rows, block = lay_out(scale)
    margin = int(height * 0.05)
    band = int(block + margin * 2.6)
    shade = Image.new('L', (1, band))
    for y in range(band):
        shade.putpixel((0, y), int(190 * (1 - y / band) ** 1.3))
    shade = shade.resize((width, band))
    if place != 'فوق':
        shade = shade.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    picture.paste(Image.new('RGB', (width, band), (0, 0, 0)), (0, 0 if place == 'فوق' else height - band), shade)
    y = margin if place == 'فوق' else height - margin - block
    for text, size in rows:
        mask, baseline = ink_line(text, path, size)
        edge = mask.filter(ImageFilter.MaxFilter(2 * max(1, size // 24) + 1))
        spot = (int((width - mask.width) / 2), int(y + size - baseline))
        picture.paste(Image.new('RGB', mask.size, INK_EDGE), spot, edge)
        picture.paste(Image.new('RGB', mask.size, INK), spot, mask)
        y += int(size * 1.5)
    return picture


def made():
    return sorted(OUT.glob('*.png'))


def drawn():
    """The painter's pictures (not the re-worded copies of one): the 30 of the trial."""
    return [p for p in made() if not p.stem.endswith('-w')]


def clean_copy(path):
    """Where a picture is kept without words, so new words can be set on it without drawing again."""
    return OUT / 'clean' / Path(path).name


def last_scene():
    return _scene


def plan(prompt, refs, size, count, words='', place='فوق', style='نسخ'):
    """One request from the page, checked, with its scene written: everything paint() needs. The painter is always
    told to leave writing out (it reverses Arabic letters); the owner's words, if any, go on afterwards."""
    global _scene
    prompt = (prompt or '').strip()
    words = (words or '').strip()
    if not prompt:
        raise ValueError('اكتب فكرة الصورة أول.')
    width, height = SIZES.get(size, SIZES['مربّع'])
    count = max(1, min(4, int(count or 1)))
    images = []
    for item in (refs or [])[:MAX_REFS]:
        from PIL import Image
        path = item[0] if isinstance(item, (list, tuple)) else item
        images.append(path if hasattr(path, 'size') else Image.open(path).convert('RGB'))
    load()
    idea = f'{prompt}\n\n{NO_WRITING}' + (f' {ROOM.get(place, ROOM["فوق"])}' if words else '')
    _scene = f'{write_scene(idea, images, (width, height)).rstrip()} {NO_WRITING_SCENE}'
    return dict(scene=_scene, images=images, width=width, height=height, count=count, words=words, place=place, style=style)


def paint(job):
    """One image of a planned request -> its path."""
    seed = random.randrange(2 ** 31)
    if FAKE:
        image = _fake(job['scene'], job['width'], job['height'], seed, job['images'])
    else:
        t = time.time()
        image = draw(_pipe, job['scene'], job['width'], job['height'], seed, job['images'])
        say(f'image {len(drawn()) + 1}: {time.time() - t:.0f} s | {usage()}')   # main memory must not climb image by image
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f'om-{len(made()) + 1:03d}-{seed}.png'
    clean_copy(path).parent.mkdir(parents=True, exist_ok=True)
    image.save(clean_copy(path))
    if job.get('words'):
        image = write_words(image, job['words'], job.get('place', 'فوق'), job.get('style', 'نسخ'))
    image.save(path)
    return str(path)


def reword(words, place='فوق', style='نسخ'):
    """New words on the latest picture, without drawing it again (an image takes minutes) -> the new copy's path."""
    words = (words or '').strip()
    if not words:
        raise ValueError('اكتب الكلام اللي تبيه على الصورة أول.')
    pictures = [p for p in drawn() if clean_copy(p).exists()]
    if not pictures:
        raise ValueError('ما في صورة لين الحين أكتب عليها.')
    latest = pictures[-1]
    from PIL import Image
    image = write_words(Image.open(clean_copy(latest)), words, place, style)
    path = OUT / f'om-{len(made()) + 1:03d}-{latest.stem.split("-")[1]}-w.png'   # after every earlier one
    image.save(path)
    return str(path)


def generate(prompt, refs, size, count, words='', place='فوق', style='نسخ'):
    """One request from the page -> the new images' paths."""
    job = plan(prompt, refs, size, count, words, place, style)
    return [paint(job) for _ in range(job['count'])]


def bundle():
    """Every image made so far in one file to download."""
    OUT.mkdir(parents=True, exist_ok=True)
    z = OUT.parent / 'om-images.zip'
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_STORED) as f:
        for p in made():
            f.write(p, p.name)
    return str(z)


def counter():
    n = len(drawn())
    return f'سويت **{n}** صورة من {GOAL}.' + (' وصلت العدد، قول لي رايك.' if n >= GOAL else '')


CSS = '''
.gradio-container { direction: rtl; max-width: 900px !important; }
.gradio-container p, .gradio-container h1, .gradio-container label span { direction: rtl; unicode-bidi: plaintext; text-align: right; }
#om-title h1 { color: #d4af37; text-align: center; margin-bottom: 0; }
#om-go { background: linear-gradient(180deg, #f0d27a, #d4af37); color: #1a1408; font-weight: 700; border: none; }
#om-scene textarea { direction: ltr; text-align: left; }
footer { display: none !important; }
'''


def build():
    import gradio as gr

    def gallery_now():
        return [str(p) for p in reversed(made())]

    def on_go(prompt, words, place, style, refs, size, count):
        """Said step by step: an image takes minutes, and a silent page looks broken."""
        t = time.time()
        try:
            yield gr.update(), counter(), 'المخرج يكتب المشهد...', gr.update()
            job = plan(prompt, refs, size, count, words, place, style)
            n = job['count']
            for i in range(n):
                yield gr.update(), counter(), f'الرسام يرسم {i + 1} من {n}... (كم دقيقة للصورة)', job['scene']
                paint(job)
                yield gallery_now(), counter(), f'طلعت {i + 1} من {n}.', job['scene']
            yield gallery_now(), counter(), f'طلعت {n} في {round(time.time() - t)} ثانية.', job['scene']
        except ValueError as e:
            yield gr.update(), counter(), str(e), gr.update()
        except Exception as e:  # shown on the page: the person at the page has no log to read
            yield gallery_now(), counter(), f'ما طلعت الصورة: {type(e).__name__}: {str(e)[:200]}', gr.update()

    def on_reword(words, place, style):
        try:
            reword(words, place, style)
            return gallery_now(), counter(), 'كتبت الكلام على آخر صورة.'
        except ValueError as e:
            return gr.update(), counter(), str(e)
        except Exception as e:  # shown on the page
            return gr.update(), counter(), f'ما انكتب الكلام: {type(e).__name__}: {str(e)[:200]}'

    def on_zip():
        return bundle() if made() else None  # an empty file to download helps nobody

    with gr.Blocks(title='استوديو الصور الخاص') as demo:
        gr.Markdown('# استوديو الصور الخاص', elem_id='om-title')
        gr.Markdown('اكتب فكرتك بالعربي: المخرج يكتب المشهد كامل والرسام يرسمه، على كرتك بدون ما تدفع بالصورة. الصورة تاخذ كم دقيقة.')
        prompt = gr.Textbox(label='فكرة الصورة', lines=3, rtl=True, elem_id='om-prompt',
                            placeholder='مثال: صورة بين الماضي والحاضر لاتحاد الإمارات')
        words = gr.Textbox(label='الكتابة على الصورة (اختياري): تنكتب بخطّ عربي صحيح فوق الرسمة، والرسام ما يكتب شي',
                           lines=2, rtl=True, elem_id='om-words', placeholder='مثال: دعاء الجمعة (السطر الأول عنوان، والباقي أصغر)')
        with gr.Row():
            place = gr.Radio(list(PLACES), value='فوق', label='مكان الكتابة', elem_id='om-place')
            style = gr.Radio(list(FONTS), value='نسخ', label='نوع الخطّ', elem_id='om-style')
        refs = gr.Gallery(label='صور شخصياتك (اختياري، لين ٤): عشان تبقى الشخصية نفسها في المشهد الجديد', type='filepath',
                          interactive=True, columns=4, height=180, elem_id='om-refs')
        with gr.Row():
            size = gr.Radio(list(SIZES), value='مربّع', label='المقاس', elem_id='om-size')
            count = gr.Slider(1, 4, value=1, step=1, label='كم صورة', elem_id='om-count')
        with gr.Row():
            go = gr.Button('ولّد', elem_id='om-go', scale=3)
            reword_btn = gr.Button('اكتب على آخر صورة بدون رسم جديد', elem_id='om-reword', scale=2)
        note = gr.Markdown('', elem_id='om-note')
        count_md = gr.Markdown(counter(), elem_id='om-counter')
        gallery = gr.Gallery(label='صورك (الأحدث أول)', value=gallery_now(), columns=3, height=520, elem_id='om-gallery')
        with gr.Accordion('المشهد اللي كتبه المخرج (بالإنجليزي)', open=False, elem_id='om-scene-box'):
            scene = gr.Textbox(value=last_scene(), show_label=False, lines=8, interactive=False, elem_id='om-scene')
        with gr.Row():
            zip_btn = gr.Button('جهّز ملف فيه كل الصور', elem_id='om-zip')
            zip_file = gr.File(label='نزّل كل الصور', elem_id='om-zipfile')
        go.click(on_go, [prompt, words, place, style, refs, size, count], [gallery, count_md, note, scene])
        reword_btn.click(on_reword, [words, place, style], [gallery, count_md, note])
        zip_btn.click(on_zip, None, zip_file)
        # the page opened again (the phone after the computer): show what was made so far, not what was there at start
        demo.load(lambda: (gallery_now(), counter(), last_scene()), None, [gallery, count_md, scene])
    return demo


CLOUDFLARED = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64'
_tunnel = None   # the backup link's process


def backup_link(port, command=None, wait=90):
    """A second public address through Cloudflare's free quick tunnel (no account), for when the page library's
    own link service is down: on 2 Dec every gradio.live link answered 504, even a blank test page opened from the
    owner's PC, while the studio itself was up. Returns the address, or None with the reason printed (the first
    link may still work). `command` replaces the downloaded program in the test."""
    global _tunnel
    import re
    import subprocess
    import tempfile
    import urllib.request
    try:
        if command is None:
            program = Path(tempfile.gettempdir()) / 'cloudflared'
            if not program.exists():
                urllib.request.urlretrieve(CLOUDFLARED, program)
                program.chmod(0o755)
            command = [str(program)]
        _tunnel = subprocess.Popen([*command, 'tunnel', '--no-autoupdate', '--url', f'http://127.0.0.1:{port}'],
                                   stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        found, said = [], []

        def read():  # keeps reading for the tunnel's whole life: a full pipe would stall it
            for line in _tunnel.stdout:
                said.append(line.rstrip())
                del said[:-12]
                hit = re.search(r'https://[a-z0-9-]+\.trycloudflare\.com', line)
                if hit and not found:
                    found.append(hit.group(0))
        reader = threading.Thread(target=read, daemon=True)
        reader.start()
        end = time.time() + wait
        while not found and time.time() < end and _tunnel.poll() is None:
            time.sleep(0.5)
        if found:
            return found[0]
        reader.join(2)
        # its own last words say why (2 Dec on Kaggle it only gave "exit code 1")
        print(f'backup link: none (the tunnel gave no address, exit code {_tunnel.poll()}). It said:\n  '
              + '\n  '.join(said[-12:]), flush=True)
    except Exception as e:  # the first link stands on its own
        print(f'backup link: none ({type(e).__name__}: {str(e)[:160]})', flush=True)
    return None


def launch(share=True, block=True):
    load()  # the downloads and the self-test happen before the link is shown: a link that cannot draw is worse than no link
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
        backup = backup_link(demo.server_port)
        if backup:
            print(f'>>> رابط احتياطي، إذا ما فتح الأوّل (Backup link): {backup}', flush=True)
    # In a notebook the cell must keep running: a free session that looks idle is shut down, and the page with it.
    while block:
        time.sleep(600)
        print(time.strftime('%H:%M'), 'الاستوديو شغّال،', len(made()), 'صورة لين الحين', flush=True)
    return demo


if __name__ == '__main__':
    launch(share=os.environ.get('OM_IMAGES_SHARE', '1') == '1')
