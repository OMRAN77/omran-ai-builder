"""The owner's private image studio: a scene writer and a painter, both open weights, on GPUs he controls.

The owner (2 Dec 2026): «تبنيلي موضوع الصور خاصه لي انا مش من نانو وgpt … لاتدمج لين ماسوي 30 صوره», and after
the first version (a 4B painter fed his words as typed): «لا تستوي ضعيف الي اريده شي قوي هذا شغل عشؤائي». His
short Arabic idea had come out as a random picture, and he does not want to write long English descriptions.

So two models:
  the writer   FLUX 3 Image Klein prompt upsampler (a 9B fine-tune, Apache-2.0): reads the short idea in any
               language, and the reference images if there are any, and writes the full scene in English;
  the painter  FLUX.2 klein 4B (Apache-2.0, 4 steps): draws that scene, with up to four reference images.
On 3 Dec he wanted pictures in seconds («الي اريد الصوره تطلع بي ثواني وليس دقائق») and chose the lighter painter
over a paid card: the 5.6B one (16 steps) took about 80 s a picture on the free card, half of it moving its 11 GB
in and out of the card. No provider is called: the weights are downloaded once and run on the machine this file
runs on. Today that is the free Kaggle pair of T4 cards: the writer and the painter's text reader in 4-bit on the
second card, the painter's image network and decoder staying on the first. The same file runs on one bigger card.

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
from concurrent.futures import Future, ThreadPoolExecutor
from pathlib import Path

# Card memory in pieces that can grow, so a freed block can be reused for a bigger one (set before the first use of
# the card, which comes later, inside load()).
os.environ.setdefault('PYTORCH_CUDA_ALLOC_CONF', 'expandable_segments:True')

PAINTER = 'black-forest-labs/FLUX.2-klein-4B'          # open (no licence click), Apache-2.0
WRITER = 'black-forest-labs/flux-3-image-klein-pup'
STEPS = 4                           # the distilled painter's own setting
GUIDANCE = 1.0                      # a step-distilled painter takes no guidance
READER_TOKENS = 512                 # what the painter's text reader reads of a scene
WRITER_TOKENS = 480                 # a scene is 100 to 350 words; past the reader's 512 tokens nothing is read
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
_hooks = []         # parts that take turns on a card (none with the light painter: it stays on its card)
READER_LAYERS = (9, 18, 27)   # the makers' defaults for this painter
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


OLD_MODEL_CACHE = 'models--black-forest-labs--flux-3-image-klein'   # the 5.6B painter's 20 GB, unused since 3 Dec


def pick_cache(need_gb=45):
    """About 40 GB of weights: send them to the roomiest disk of the machine. Must run before the hub library
    is imported, which is when it reads HF_HOME."""
    if not Path('/kaggle').exists():
        return
    for old in Path.home().glob(f'.cache/huggingface/hub/{OLD_MODEL_CACHE}'):  # a session that ran the 5.6B painter
        shutil.rmtree(old, ignore_errors=True)
        print('removed the old painter\'s model files (20 GB) to make room', flush=True)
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
    with _writer_lock:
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


def assemble(text_encoder, tokenizer, vae, transformer, device=None):
    """The painter from its parts, as the makers' pipeline builds it, without its text reader: that stays where it
    was loaded (the writer's card) and read_scene() hands its reading to the pipeline. On a card (`device`) the
    image network (8 GB in half precision) and the decoder both stay there: nothing moves between pictures (the
    5.6B painter moved 11 GB in and out of main memory for each one, about half of its 80 s)."""
    global _reader
    import torch
    from diffusers import Flux2KleinPipeline
    keep = tuple(getattr(transformer, '_keep_in_fp32_modules', None) or ())
    for name, module in transformer.named_modules():
        if name.split('.')[-1] in keep:
            module.to(torch.float32)
    if device is not None:
        transformer.to(f'cuda:{device}')
        vae.to(f'cuda:{device}')
    pipe = Flux2KleinPipeline.from_pretrained(PAINTER, text_encoder=None, tokenizer=tokenizer, vae=vae, transformer=transformer)
    _reader = (text_encoder.eval(), tokenizer)
    del _hooks[:]
    return pipe


def read_scene(scene, device, dtype):
    """The written scene as the painter's text reader reads it (in full precision, on its own card), moved to the
    card that draws. Half precision ends at 65504: numbers past it are clipped there instead of becoming infinite,
    which the image network turns into a black frame (Kaggle, 2 Dec: "empty frame from text" in float16)."""
    global _last_read
    import torch
    from diffusers import Flux2KleinPipeline
    model, tokenizer = _reader
    embeds = Flux2KleinPipeline._get_qwen3_prompt_embeds(
        text_encoder=model, tokenizer=tokenizer, prompt=scene, dtype=torch.float32, device=model.device,
        max_sequence_length=READER_TOKENS, hidden_states_layers=READER_LAYERS)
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
    """Every block of 1 MB or more taken from the machine directly and given back the moment it is freed. With the
    5.6B painter each image moved the 11 GB image network to the card and back; Linux by default serves blocks up to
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
    """The painter's text reader (a 4B language model) in 4-bit on the writer's card, so the painter's own card keeps
    room for its image network and decoder together; its weights load straight onto the card, as the writer's do.
    It computes in full precision whatever the painter uses: in half precision the 5.6B painter's reader overflowed
    into a black frame (2 Dec), and the T4 only imitates bfloat16, slowly."""
    import torch
    from transformers import AutoTokenizer, BitsAndBytesConfig, Qwen3ForCausalLM
    quant = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type='nf4', bnb_4bit_use_double_quant=True,
                               bnb_4bit_compute_dtype=torch.float32)
    model = Qwen3ForCausalLM.from_pretrained(PAINTER, subfolder='text_encoder', quantization_config=quant,
                                             dtype=torch.float32, device_map={'': f'cuda:{device}'})
    return model.eval(), AutoTokenizer.from_pretrained(PAINTER, subfolder='tokenizer')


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
    from diffusers import AutoencoderKLFlux2, Flux2Transformer2DModel
    from huggingface_hub import snapshot_download
    dtype = getattr(torch, mode)
    text_encoder, tokenizer = load_reader(reader_device)
    say(f'  text reader on card {reader_device} | {usage()}')
    root = Path(snapshot_download(PAINTER, allow_patterns=['transformer/*']))
    transformer = lean_load(Flux2Transformer2DModel, root / 'transformer', dtype)
    if dtype == torch.float16:
        guard_half(transformer)
    say(f'  image network in main memory | {usage()}')
    vae = AutoencoderKLFlux2.from_pretrained(PAINTER, subfolder='vae', torch_dtype=torch.float32)
    pipe = assemble(text_encoder, tokenizer, vae.eval(), transformer, device)
    say(f'  image network and decoder on card {device} | {usage()}')
    return pipe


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


# 3 Dec, the owner on a woman under a crescent moon drawn from her photo: «الشكل تغير الملامح». The dress came through,
# the face did not: in a waist-up photo the face is a sixth of the frame, about 130 pixels at REF_PIXELS[1], some 70 of
# the painter's 16-pixel tokens for a whole identity. So a person's photo also goes in as a close-up of the face, cut
# from the original (never enlarged), as one more reference that the scene names.
FACE_PIXELS = 512 * 512    # the close-up's budget: about a thousand tokens of face, a few seconds more per picture
FACE_CLOSE = 0.4           # a face already this share of the photo's shorter side is close enough as it is
FACE_ROOM = 2.2            # the close-up's side in face widths: the hair, the jaw and the ears with it
FACE_REFS = 2              # with three or four photos each is small already and the picture slower: no close-ups
ORDINALS = ('first', 'second', 'third', 'fourth')   # the writer's own way of naming the references
# OpenCV's face finder (YuNet, MIT, 230 KB) from OpenCV's own page, pinned. It runs here on the CPU: the photo goes
# nowhere. (OpenCV 5 dropped the older finder that came inside the library.)
FACE_FINDER = ('opencv/face_detection_yunet', 'face_detection_yunet_2023mar.onnx', '3cc26e7f1014a5ee5d74a42acee58bafc9d0a310')
FACE_SURE = 0.8            # the finder's confidence for a face
FACE_LEAST = 0.03          # smaller than this share of the photo's shorter side: a face in the background


def bgr(image):
    import numpy as np
    return np.ascontiguousarray(np.asarray(image.convert('RGB'))[:, :, ::-1])   # OpenCV reads blue first


def detect_faces(image):
    """Every face in a picture, biggest first, background faces left out -> the finder's rows in the picture's own
    pixels: x, y, w, h, five points (eyes, nose, mouth corners), confidence."""
    import cv2
    import numpy as np
    from huggingface_hub import hf_hub_download
    repo, name, revision = FACE_FINDER
    small = image.convert('RGB')
    scale = min(1.0, 1024 / max(small.size))
    if scale < 1:
        small = small.resize((max(1, round(small.width * scale)), max(1, round(small.height * scale))))
    finder = cv2.FaceDetectorYN.create(hf_hub_download(repo, name, revision=revision), '', small.size, FACE_SURE, 0.3, 50)
    _, found = finder.detect(bgr(small))
    rows = [np.concatenate([np.asarray(f[:14], np.float32) / scale, np.asarray(f[14:15], np.float32)])
            for f in (found if found is not None else ())]
    rows = [r for r in rows if max(r[2], r[3]) >= min(image.size) * FACE_LEAST]
    return sorted(rows, key=lambda r: -max(r[2], r[3]))


def one_face(rows):
    """The one clear face among `rows`, or None: none, or two of like size (a group's faces would mix into one)."""
    if not rows or (len(rows) > 1 and max(rows[1][2], rows[1][3]) >= max(rows[0][2], rows[0][3]) * 0.5):
        return None
    return rows[0]


def square(row):
    """A finder's row -> (left, top, side) of a square around the face."""
    side = max(float(row[2]), float(row[3]))
    cx, cy = float(row[0]) + float(row[2]) / 2, float(row[1]) + float(row[3]) / 2
    return round(cx - side / 2), round(cy - side / 2), round(side)


def find_face(image):
    """The one clear face in a photo -> (left, top, side) of a square around it in its pixels, or None."""
    row = one_face(detect_faces(image))
    return None if row is None else square(row)


def close_up(image, face):
    """A square FACE_ROOM faces wide around the face (a little low: chin and neck rather than sky over the hair),
    moved inside the photo, then shrunk to FACE_PIXELS; never enlarged."""
    x, y, s = face
    side = min(int(s * FACE_ROOM), image.width, image.height)
    cx, cy = x + s / 2, y + s * 0.6
    left = int(min(max(cx - side / 2, 0), image.width - side))
    top = int(min(max(cy - side / 2, 0), image.height - side))
    return shrink(image.crop((left, top, left + side, top + side)), FACE_PIXELS)


def face_refs(images):
    """The close-ups to add after the owner's photos -> [(close-up, number of the photo it was cut from)]."""
    if not images or len(images) > FACE_REFS:
        return []
    out = []
    for n, image in enumerate(images, 1):
        try:
            face = find_face(image)
        except Exception as e:  # no detector on this machine: the photos alone, as before, and the log says so
            say(f'face close-up skipped: {type(e).__name__}: {str(e)[:120]}')
            return []
        if face and face[2] < min(image.size) * FACE_CLOSE:
            out.append((close_up(image, face), n))
    return out


def face_line(faces, count):
    """What the scene says of the close-ups, first (the reader reads the start of a long scene for certain)."""
    return ' '.join(f'The {ORDINALS[count + i]} image is a close-up of the face of the same person as in the {ORDINALS[n - 1]} '
                    'image, not another person and not a picture to show: in the new image that person has exactly this '
                    'face, with the same face shape, eyes, eyebrows, nose, lips, skin tone and age.'
                    for i, (_, n) in enumerate(faces))


# 3 Dec, the owner after a picture of two people drawn from two photos (each face a stranger's, though one photo alone had
# kept its face): «اذا صورتين يغير ملامح الوجه». The painter holds one face well, two at once badly. So after the drawing
# each face is drawn again alone: the studio finds the faces in the picture, tells whose each is with OpenCV's face
# matcher (SFace, Apache-2.0, pinned; it runs here, nothing is sent), redraws that face from its owner's close-up at
# 512 px, and keeps the new face only when the matcher finds it nearer to the photo. Both numbers go to the log.
FACE_PRINTS = ('opencv/face_recognition_sface', 'face_recognition_sface_2021dec.onnx', '3d7082438a6e4551e840c9b2bb60b71e8da4b524')
FIX_PIXELS = 512           # the face pass draws a square this big
FIX_LEAST = 48             # a drawn face smaller than this (in pixels) is left as drawn
FIX_ENOUGH = 0.6           # a drawn face this like its photo is left too (one person's photos scored 0.54 to 0.67)
# 4 Dec, the owner after the first picture with the pass: «مغير ملامح الشخصيات». The log: photo 1 0.41 -> 0.43, photo 2
# 0.57 -> 0.70; the painter's redraw moves a face only a little toward its photo. So the photo's own face goes first: lined
# up on the drawn face by the finder's five points, its colour matched to the drawing, pasted inside an oval from the
# eyebrows to the chin. On a real picture of two people (by hand, 4 Dec) a stranger's photo pasted so went 0.11 -> 0.73
# against that photo and 0.13 -> 0.52 against another photo of the same person, which the pass never saw. The redraw is
# left for a head turned another way and a photo's face too small to be enlarged sharp.
FIX_FIT = 0.2              # after lining up, the five points may miss by this share of the eye distance; more = another pose
FIX_ENLARGE = 2.5          # the photo's face may be enlarged at most this much (more would be blurred among sharp lines)
FIX_SCENE = ('Replace only the face of the person in the first image with the face of the person in the second image: '
             'exactly the same face shape, eyes, eyebrows, nose, lips, skin tone and age. Keep the head pose, the expression, '
             'the hair, the headwear, the clothes, the light and everything else in the first image exactly as they are. '
             'The image itself contains no text, no letters, no calligraphy and no writing of any kind.')
_face_tools = {}


def face_print(image, row):
    """The matcher's print of the face at `row` in `image` (it lines the face up by its five points first)."""
    import cv2
    import numpy as np
    from huggingface_hub import hf_hub_download
    if 'prints' not in _face_tools:
        repo, name, revision = FACE_PRINTS
        _face_tools['prints'] = cv2.FaceRecognizerSF.create(hf_hub_download(repo, name, revision=revision), '')
    matcher = _face_tools['prints']
    return matcher.feature(matcher.alignCrop(bgr(image), np.asarray(row, np.float32))).copy()


def likeness(a, b):
    """How alike two prints are: the matcher's cosine, about 0.36 and above for one person in its makers' tests."""
    import cv2
    return float(_face_tools['prints'].match(a, b, cv2.FaceRecognizerSF_FR_COSINE))


def find_people(images):
    """The owner's photos with one clear face each -> [{'n': photo number, 'close': its face close-up, 'print'}]."""
    people = []
    for n, image in enumerate(images, 1):
        try:
            row = one_face(detect_faces(image))
            if row is not None:
                people.append({'n': n, 'close': close_up(image, square(row)), 'print': face_print(image, row),
                               'photo': image, 'row': row})
        except Exception as e:  # no finder or matcher on this machine: the picture as drawn, and the log says why
            say(f'face pass skipped: {type(e).__name__}: {str(e)[:120]}')
            return []
    return people


def best_pairs(scores):
    """people x drawn faces -> the one-to-one pairs (person, face) with the highest total likeness (a few each at most)."""
    from itertools import permutations
    people, faces = len(scores), len(scores[0]) if scores else 0
    if not people or not faces:
        return []
    if people <= faces:
        options = ([(i, j) for i, j in enumerate(p)] for p in permutations(range(faces), people))
    else:
        options = ([(i, j) for j, i in enumerate(p)] for p in permutations(range(people), faces))
    return max(options, key=lambda pairs: sum(scores[i][j] for i, j in pairs))


def face_mask(size, face):
    """An oval over the face inside a square of `size`, soft at its edge, so the new face meets the old picture unseen."""
    from PIL import Image, ImageDraw, ImageFilter
    x, y, w, h = face
    mask = Image.new('L', (size, size), 0)
    ImageDraw.Draw(mask).ellipse([x - w * 0.12, y - h * 0.22, x + w * 1.12, y + h * 1.12], fill=255)
    return mask.filter(ImageFilter.GaussianBlur(max(2, w * 0.1)))


def move_face(image, row, photo, prow):
    """The photo's own face (its finder row `prow`) moved onto the drawn face at `row`: lined up by the five points, its
    colour matched to the drawn face's, pasted inside an oval from the eyebrows to the chin with a soft rim -> (the new
    picture, '') or (None, why not)."""
    import cv2
    import numpy as np
    from PIL import Image
    src = np.asarray(prow[4:14], np.float32).reshape(5, 2)
    dst = np.asarray(row[4:14], np.float32).reshape(5, 2)
    eyes = float(np.linalg.norm(dst[0] - dst[1]))
    m = cv2.estimateAffinePartial2D(src, dst, method=cv2.LMEDS)[0] if eyes >= 1 else None
    if m is None:
        return None, 'its points do not line up'
    miss = float(np.sqrt(((np.hstack([src, np.ones((5, 1), np.float32)]) @ m.T - dst) ** 2).sum(1)).max()) / eyes
    if miss > FIX_FIT:
        return None, f'the head is turned another way (points miss by {miss:.2f})'
    enlarge = float(np.hypot(m[0, 0], m[0, 1]))
    if enlarge > FIX_ENLARGE:
        return None, f'the face in the photo is too small (x{enlarge:.1f})'
    drawn = bgr(image)
    size = (drawn.shape[1], drawn.shape[0])
    moved = cv2.warpAffine(bgr(photo), m, size, flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    inside_photo = cv2.warpAffine(np.full(bgr(photo).shape[:2], 255, np.uint8), m, size)
    left_eye, right_eye, _, mouth_left, mouth_right = dst
    eye_y, mouth_y = (left_eye[1] + right_eye[1]) / 2, (mouth_left[1] + mouth_right[1]) / 2
    centre = (round(float(left_eye[0] + right_eye[0] + mouth_left[0] + mouth_right[0]) / 4), round(float(eye_y * 0.45 + mouth_y * 0.55)))
    axes = (max(1, round(eyes * 0.95)), max(1, round(float(mouth_y - eye_y) * 1.3)))   # brows to chin, cheek to cheek
    tilt = float(np.degrees(np.arctan2(right_eye[1] - left_eye[1], right_eye[0] - left_eye[0])))
    oval = np.zeros(drawn.shape[:2], np.uint8)
    cv2.ellipse(oval, centre, axes, tilt, 0, 360, 255, -1)
    oval = cv2.bitwise_and(oval, inside_photo)
    inside = oval > 0
    if inside.sum() < 50:
        return None, 'no room for the face'
    # the colour: the photo's light and tint brought to the drawing's, inside the oval
    lab_drawn = cv2.cvtColor(drawn, cv2.COLOR_BGR2LAB).astype(np.float32)
    lab = cv2.cvtColor(moved, cv2.COLOR_BGR2LAB).astype(np.float32)
    for c in range(3):
        want, have = lab_drawn[..., c][inside], lab[..., c][inside]
        spread = float(np.clip((want.std() + 1e-3) / (have.std() + 1e-3), 0.7, 1.4)) if c == 0 else 1.0
        lab[..., c] = (lab[..., c] - have.mean()) * spread + want.mean()
    moved = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
    # the rim: the photo's face whole in the middle, fading to the drawing inside the oval and nothing past it
    rim = max(1, round(eyes * 0.08))
    soft = cv2.erode(oval, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)), iterations=2 * rim)
    soft = cv2.GaussianBlur(soft, (0, 0), rim).astype(np.float32) * inside / 255
    soft = soft[..., None]
    out = (moved * soft + drawn * (1 - soft)).round().astype(np.uint8)
    return Image.fromarray(np.ascontiguousarray(out[:, :, ::-1])), ''


def fix_faces(image, people, seed, redraw=None):
    """Each drawn face that is one of `people` made like that person's photo: the photo's own face moved onto it first
    (move_face), else drawn again alone from the close-up (`redraw`: crop, close-up, seed -> a FIX_PIXELS square; the
    painter by default); either kept only when the matcher finds it nearer to the photo."""
    from PIL import Image
    if not people:
        return image
    redraw = redraw or (lambda crop, close, s: draw(_pipe, FIX_SCENE, FIX_PIXELS, FIX_PIXELS, s, refs=[crop, close]))
    rows = [r for r in detect_faces(image) if max(r[2], r[3]) >= FIX_LEAST]
    if not rows:
        say('face pass: no face big enough in the picture')
        return image
    prints = [face_print(image, r) for r in rows]
    for i, j in best_pairs([[likeness(p['print'], f) for f in prints] for p in people]):
        person, row = people[i], rows[j]
        before = likeness(person['print'], prints[j])
        if before >= FIX_ENOUGH:
            say(f'face pass: photo {person["n"]}: likeness {before:.2f}, already like the photo')
            continue
        fx, fy = float(row[0]) + float(row[2]) / 2, float(row[1]) + float(row[3]) / 2

        def moved():
            if person.get('photo') is None:
                return None
            tried, why = move_face(image, row, person['photo'], person['row'])
            if tried is None:
                say(f'face pass: photo {person["n"]}: photo face not moved: {why}')
            return tried

        def redrawn():
            side = min(int(square(row)[2] * FACE_ROOM), image.width, image.height)
            left = int(min(max(fx - side / 2, 0), image.width - side))
            top = int(min(max(fy + float(row[3]) * 0.1 - side / 2, 0), image.height - side))   # a little low, as close_up()
            crop = image.crop((left, top, left + side, top + side))
            new = redraw(crop.resize((FIX_PIXELS, FIX_PIXELS)), person['close'], seed + 1 + i).convert('RGB').resize(crop.size)
            face = (float(row[0]) - left, float(row[1]) - top, float(row[2]), float(row[3]))
            tried = image.copy()
            tried.paste(Image.composite(new, crop, face_mask(side, face)), (left, top))
            return tried

        for how, make in (('photo face', moved), ('redrawn', redrawn)):
            t = time.time()
            tried = make()
            if tried is None:
                continue
            near = [r for r in detect_faces(tried) if abs(r[0] + r[2] / 2 - fx) < row[2] / 2 and abs(r[1] + r[3] / 2 - fy) < row[3] / 2]
            after = likeness(person['print'], face_print(tried, near[0])) if near else -1.0
            kept = after > before
            say(f'face pass: photo {person["n"]}: likeness {before:.2f} -> {after:.2f}, {how}, {"kept" if kept else "dropped"} '
                f'({time.time() - t:.0f} s)')
            if kept:
                image = tried
                break
    return image


def draw(pipe, scene, width, height, seed, refs=None, steps=None, faces=()):
    """One image from a written scene. The pipeline stops at the latents and the full-precision decoder finishes
    (a half-precision decoder overflows into a black frame; the pipeline would hand it half-precision latents).
    `faces`: close-ups of the people in `refs` (face_refs), after them and at their own size."""
    import torch
    kinds = {p.dtype for p in pipe.components['transformer'].parameters()} - {torch.float32}
    with torch.no_grad():
        embeds = read_scene(scene, pipe._execution_device, kinds.pop() if kinds else torch.float32)
    kwargs = dict(prompt_embeds=embeds, height=height, width=width, num_inference_steps=steps or STEPS,
                  guidance_scale=GUIDANCE, generator=torch.Generator().manual_seed(seed), output_type='latent')
    if refs:
        kwargs['image'] = [shrink(r, REF_PIXELS[min(len(refs), MAX_REFS)]) for r in refs] + list(faces or ())
    try:
        with torch.no_grad():
            latents = pipe(**kwargs).images
            vae = pipe.components['vae']
            image = vae.decode(latents.to(vae.device, vae.dtype), return_dict=False)[0]
        return pipe.image_processor.postprocess(image, output_type='pil')[0]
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

    with watch('downloading the painter (16 GB)'):
        snapshot_download(PAINTER, allow_patterns=['*.json', '*.txt', '*.jinja', 'scheduler/*', 'tokenizer/*', 'text_encoder/*',
                                                   'transformer/*', 'vae/*'])
    last = None
    for mode in precisions():
        pipe = None
        try:
            with watch(f'loading the painter ({mode}): its text reader onto card {cards - 1}, its image network onto card 0'):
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
# The owner (3 Dec) on the first two typefaces: «الكتابات ضعيفه جدا والخط عادي», then «عطني الخطوط اكثر»: these are the
# sixteen of the sheet he was shown, numbered the same (all SIL Open Font License, from Google Fonts), drawn in gold.
FONT_HOME = 'https://github.com/google/fonts/raw/main/ofl/'
FONTS = {   # name on the page -> (file under FONT_HOME, weight taken from a variable face, or None)
    '1 رقعة': ('arefruqaa/ArefRuqaa-Bold.ttf', None),
    '2 رقعة عريضة': ('rakkas/Rakkas-Regular.ttf', None),
    '3 نستعليق': ('notonastaliqurdu/NotoNastaliqUrdu[wght].ttf', 700),
    '4 نسخ قديم': ('amiriquran/AmiriQuran-Regular.ttf', None),
    '5 كاتبة': ('katibeh/Katibeh-Regular.ttf', None),
    '6 كوفي مزخرف': ('reemkufi/ReemKufi[wght].ttf', 700),
    '7 كوفي عريض': ('kufam/Kufam[wght].ttf', 800),
    '8 كوفي حديث': ('mada/Mada[wght].ttf', 800),
    '9 ملصق': ('lalezar/Lalezar-Regular.ttf', None),
    '10 مدوّر': ('lemonada/Lemonada[wght].ttf', 700),
    '11 مرح': ('marhey/Marhey[wght].ttf', 700),
    '12 مضغوط': ('jomhuria/Jomhuria-Regular.ttf', None),
    '13 عريض حديث': ('changa/Changa[wght].ttf', 800),
    '14 مدوّر عريض': ('baloobhaijaan2/BalooBhaijaan2[wght].ttf', 800),
    '15 أنيق': ('elmessiri/ElMessiri[wght].ttf', 700),
    '16 ثقيل': ('cairo/Cairo[slnt,wght].ttf', 800),
}
DEFAULT_FONT = '1 رقعة'
FALLBACK_FONT = '4 نسخ قديم'   # has every vowel and Quran mark: a line another face cannot draw whole is set in it
# 3 Dec, the owner: «تخلي الذكاء الاصطناعي الي يختار مش انا اكتب»، ثمّ «ويختار المكان المناسب الي الكتابة»: the kind of words
# and their place are the studio's choice unless he picks one.
AUTO = 'خلّه يختار'
PLACES = (AUTO, 'فوق', 'تحت')
NO_WRITING = 'مهم: بدون أي كتابة أو حروف أو خطّ في الصورة نفسها.'
NO_WRITING_SCENE = 'The image itself contains no text, no letters, no calligraphy and no writing of any kind.'
ROOM = {'فوق': 'واترك أعلى الصورة هادئًا وبسيطًا لعنوان يُضاف بعدين.',
        'تحت': 'واترك أسفل الصورة هادئًا وبسيطًا لعنوان يُضاف بعدين.'}
ROOM_MANY = {'فوق': 'واترك الثلث العلوي من الصورة هادئًا وبسيطًا (سماء أو خلفية سادة) لكلام من عدّة أسطر يُضاف بعدين.',
             'تحت': 'واترك الثلث السفلي من الصورة هادئًا وبسيطًا (أرض أو خلفية سادة) لكلام من عدّة أسطر يُضاف بعدين.'}
INK_EDGE = (34, 20, 5)
GOLD = ((0.0, (255, 246, 205)), (0.38, (240, 198, 92)), (0.55, (196, 136, 38)), (0.72, (250, 212, 118)),
        (1.0, (150, 92, 20)))
CREAM = ((0.0, (255, 255, 248)), (1.0, (246, 232, 200)))
EDGE = 0.06                  # the dark edge, as a share of the letters' size


def room(place, words, many=False):
    """What the painter is told to leave calm for the words: a title's strip, or half the picture for many lines
    (`many`: words still being written, always several lines). Left to the studio, the top: a sky, mostly."""
    many = many or len([line for line in (words or '').splitlines() if line.strip()]) > 2
    return (ROOM_MANY if many else ROOM).get(place, (ROOM_MANY if many else ROOM)['فوق'])


def font_file(style):
    """The typeface's file, fetched once; a variable face is fixed at its weight once too (a heavy static copy)."""
    import tempfile
    import urllib.parse
    import urllib.request
    name, weight = FONTS.get(style, FONTS[DEFAULT_FONT])
    folder = Path(os.environ.get('OM_IMAGES_FONTS', Path(tempfile.gettempdir()) / 'om-fonts'))
    raw = folder / name.rsplit('/', 1)[1].replace('[', '-').replace(']', '').replace(',', '-')
    if not raw.exists():
        folder.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(FONT_HOME + urllib.parse.quote(name), raw)
    if weight is None:
        return raw
    fixed = raw.with_name(f'{raw.stem}-{weight}.ttf')
    if not fixed.exists():
        instancer = font_tools()
        from fontTools.ttLib import TTFont
        face = TTFont(raw)
        axes = {a.axisTag: a for a in face['fvar'].axes}
        place = {tag: a.defaultValue for tag, a in axes.items()}
        place['wght'] = min(axes['wght'].maxValue, weight)
        if 'slnt' in axes:
            place['slnt'] = 0
        instancer.instantiateVariableFont(face, place).save(fixed)
    return fixed


def font_tools():
    """fontTools fixes a variable face at one weight. Installed on first use."""
    try:
        from fontTools.varLib import instancer
    except ImportError:
        import subprocess
        import sys
        subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'fonttools'], check=True)
        from fontTools.varLib import instancer
    return instancer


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


def covers(text, path):
    """Whether the typeface has every letter and mark of the line (HarfBuzz gives glyph 0 for a missing one)."""
    return all(glyph != 0 for glyph, _, _ in shape(text, path, 64)[0])


def metal(mask, size, stops, bevel):
    """The letters' face: a vertical blend of `stops` over their height, lit from the top left when `bevel`."""
    import numpy as np
    from PIL import Image, ImageFilter
    ys = np.linspace(0, 1, mask.height)
    face = np.stack([np.interp(ys, [s for s, _ in stops], [c[i] for _, c in stops]) for i in range(3)], axis=1)
    face = np.repeat(face[:, None, :], mask.width, axis=1)
    if bevel:
        soft = np.asarray(mask.filter(ImageFilter.GaussianBlur(size * 0.035)), dtype=np.float32) / 255
        dy, dx = np.gradient(soft)
        light = 0.6 * dx + 0.8 * dy
        face = face + light[..., None] / (np.abs(light).max() + 1e-6) * 110
    return Image.fromarray(np.clip(face, 0, 255).astype(np.uint8))


def gold_line(picture, text, path, size, top, title):
    """One line, centred, its ink starting at `top`: a soft dark halo so it reads on a light sky, a drop shadow, a
    dark edge, and the letters in gold leaf with a bevel (the title) or in cream (the lines under it). -> ink height."""
    from PIL import Image, ImageFilter
    mask, _ = ink_line(text, path, size)
    box = mask.getbbox()
    if not box:
        return 0
    ink = mask.crop((0, box[1], mask.width, box[3]))
    pad = int(size * 0.5)
    m = Image.new('L', (ink.width + 2 * pad, ink.height + 2 * pad))
    m.paste(ink, (pad, pad))
    spot = ((picture.width - m.width) // 2, int(top) - pad)

    def grown(share):
        return m.filter(ImageFilter.MaxFilter(2 * max(1, int(size * share)) + 1))

    halo = grown(0.08).filter(ImageFilter.GaussianBlur(size * 0.22)).point(lambda v: int(v * 0.45))
    picture.paste(Image.new('RGB', m.size, (10, 12, 20)), spot, halo)
    shadow = grown(EDGE).filter(ImageFilter.GaussianBlur(size * 0.05)).point(lambda v: int(v * 0.7))
    picture.paste(Image.new('RGB', m.size, (0, 0, 0)), (spot[0] + int(size * 0.04), spot[1] + int(size * 0.06)), shadow)
    picture.paste(Image.new('RGB', m.size, INK_EDGE), spot, grown(EDGE))
    picture.paste(metal(m, size, GOLD if title else CREAM, title), spot, m)
    return ink.height


CALM = 7.0          # detail (0-255 grey, the picture seen 160 px wide) below which a row is calm
MARGIN = 0.05       # the words' distance from the picture's edge, as a share of its height
# 3 Dec, the owner on six big lines over a family's faces: «الخط صغير ومرتب مش فوق الصوره ويغطي… مش صوره صارت صبوره
# كلها كتابة». The words are small and take at most this share of the height, however many lines; less when the
# calm part of the picture is shorter, down to MIN_SHARE.
MAX_SHARE = 0.25   # with the margin the words stay in the top (or bottom) third
MIN_SHARE = 0.18
TITLE_SIZE, LINE_SIZE = 0.07, 0.04   # of the picture's shorter side (they were 0.12 and 0.062)
LEAST_SCALE = 0.6                    # squeezed no smaller than this: a line still reads on a phone


def busy_rows(image):
    """How busy each row of the picture is across the middle, where the words go: its detail (the picture seen small,
    less a blurred copy of itself), so a sail, a face or a skyline counts and the grain of a sky or a sunset's smooth
    change of colour does not (as edges, a sunset sky read busy and squeezed the words into its top third). A narrow
    subject still shows: the strong end of the row is read, not its average."""
    import numpy as np
    from PIL import ImageFilter
    w = 160
    small = image.convert('L').resize((w, max(16, round(w * image.height / image.width))))
    sharp = np.asarray(small.filter(ImageFilter.GaussianBlur(1)), dtype=np.float32)
    soft = np.asarray(small.filter(ImageFilter.GaussianBlur(4)), dtype=np.float32)
    side = int(w * 0.06)
    return np.percentile(np.abs(sharp - soft)[:, side:w - side], 96, axis=1)


def calm_reach(rows):
    """How far the calm stretch from the top edge reaches, as a share of the height. A bird or a cloud's edge (a few
    rows) does not end it; the subject does."""
    import numpy as np
    n = len(rows)
    window = max(3, n // 25)
    for i in range(n):
        if np.median(rows[i:i + window]) > CALM:
            return i / n
    return 1.0


def pick_place(image):
    """Where the words go when the studio picks: the edge, top or bottom, whose calm stretch reaches further (the
    top on a near tie: a title reads there first), and how far it reaches, as a share of the height. Neither long
    enough (a busy picture all over): the quieter of the two strips the words would take at their least."""
    rows = busy_rows(image)
    top, bottom = calm_reach(rows), calm_reach(rows[::-1])
    if max(top, bottom) < MIN_SHARE:
        k = max(1, int(len(rows) * MIN_SHARE))
        return ('فوق', top) if rows[:k].mean() <= rows[-k:].mean() * 1.1 else ('تحت', bottom)
    return ('فوق', top) if top >= bottom * 0.8 else ('تحت', bottom)


def write_words(image, words, place='فوق', style=DEFAULT_FONT):
    """The owner's words on the picture: the first line as the title in gold, the others smaller in cream, each wrapped
    to most of the width, all small and shrunk together to fit MAX_SHARE of the height, over a light shade from the
    edge. A line the chosen typeface cannot draw whole (a Quran mark, say) is set in the fallback face. Left to the
    studio (AUTO), they go to the calmer edge and are shrunk to its calm stretch, so they do not cover the subject: on
    3 Dec six lines at the top covered a boat's sail (the owner: «يختار المكان المناسب الي الكتابة»), then a family's
    faces («الخط صغير ومرتب مش فوق الصوره ويغطي»)."""
    from PIL import Image
    lines = [line.strip() for line in (words or '').splitlines() if line.strip()]
    if not lines:
        return image
    picture = image.convert('RGB')
    width, height = picture.size
    chosen = font_file(style)
    faces = [chosen if covers(line, chosen) else font_file(FALLBACK_FONT) for line in lines]
    share = MAX_SHARE
    if place not in PLACES[1:]:
        place, reach = pick_place(picture)
        share = min(share, max(MIN_SHARE, reach - MARGIN * 1.6))

    def lay_out(scale):
        rows = []
        for i, (line, path) in enumerate(zip(lines, faces)):
            size = max(14, int(min(width, height) * (TITLE_SIZE if i == 0 else LINE_SIZE) * scale))   # tall: by its width
            row = []
            for word in line.split():
                if row and shape(' '.join(row + [word]), path, size)[1] > width * 0.8:
                    rows.append((' '.join(row), size, path, i == 0))
                    row = []
                row.append(word)
            rows.append((' '.join(row), size, path, i == 0))
        return rows, sum(int(size * 1.45) for _, size, _, _ in rows) - int(rows[-1][1] * 0.45)

    scale = 1.0
    rows, block = lay_out(scale)
    while block > height * share and scale > LEAST_SCALE:
        scale *= 0.9
        rows, block = lay_out(scale)
    margin = int(height * MARGIN)
    band = int(block + margin * 2)   # the shade fades out just past the last line
    shade = Image.new('L', (1, band))
    for y in range(band):
        shade.putpixel((0, y), int(130 * (1 - y / band) ** 1.1))
    shade = shade.resize((width, band))
    if place != 'فوق':
        shade = shade.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    picture.paste(Image.new('RGB', (width, band), (8, 14, 30)), (0, 0 if place == 'فوق' else height - band), shade)
    y = margin if place == 'فوق' else height - margin - block
    for text, size, path, title in rows:
        gold_line(picture, text, path, size, y, title)
        y += int(size * 1.45)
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


# The words themselves (3 Dec, the owner: «انا اطلب دعاء مش كلمة دعاء الجمعه، وكلام غزل وكلام طيب وشعر…»). The writer on
# the second card writes them. A verse is never written from memory: «دعاء من القرآن» takes one of QURAN_DUAS, word for
# word from the Tanzil «simple» text (the verses are in tests/om-images-quran.json; only the pause signs are left out).
# The prophet's own supplications are not here: no hadith source could be checked when this was written.
KINDS = ('دعاء من القرآن', 'دعاء عام', 'غزل', 'كلام طيب', 'شعر', 'حكمة', 'تهنئة')
QURAN_DUAS = (   # (lines, where, verses, topic words)
    ('رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً\nوَفِي الْآخِرَةِ حَسَنَةً\nوَقِنَا عَذَابَ النَّارِ', 'البقرة  ٢٠١', '2:201',
     'دنيا آخرة خير جمعة'),
    ('رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا\nوَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً\nإِنَّكَ أَنْتَ الْوَهَّابُ',
     'آل عمران  ٨', '3:8', 'قلب هداية ثبات رحمة'),
    ('رَبِّ اشْرَحْ لِي صَدْرِي\nوَيَسِّرْ لِي أَمْرِي', 'طه  ٢٥–٢٦', '20:25 20:26', 'امتحان اختبار دراسة تيسير عمل شغل'),
    ('رَبِّ زِدْنِي عِلْمًا', 'طه  ١١٤', '20:114', 'علم دراسة امتحان اختبار مدرسة جامعة'),
    ('رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا\nوَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ\nوَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا', 'الفرقان  ٧٤',
     '25:74', 'زوج زوجة عيال أولاد ذرية بيت عائلة أسرة زواج'),
    ('رَبِّ ارْحَمْهُمَا\nكَمَا رَبَّيَانِي صَغِيرًا', 'الإسراء  ٢٤', '17:24', 'أمي أبوي والد والدين والدي والدتي'),
    ('رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ\nيَوْمَ يَقُومُ الْحِسَابُ', 'إبراهيم  ٤١', '14:41',
     'والدين والدي والدتي مغفرة جمعة'),
    ('رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ\nمِنْ خَيْرٍ فَقِيرٌ', 'القصص  ٢٤', '28:24', 'رزق عمل شغل وظيفة خير'),
    ('حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', 'آل عمران  ١٧٣', '3:173', 'ظلم خوف توكل كرب'),
    ('لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ\nإِنِّي كُنْتُ مِنَ الظَّالِمِينَ', 'الأنبياء  ٨٧', '21:87', 'كرب ضيق حزن توبة'),
    ('رَبَّنَا ظَلَمْنَا أَنْفُسَنَا\nوَإِنْ لَمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا\nلَنَكُونَنَّ مِنَ الْخَاسِرِينَ', 'الأعراف  ٢٣', '7:23',
     'توبة مغفرة ذنب استغفار'),
    ('رَبَّنَا أَتْمِمْ لَنَا نُورَنَا وَاغْفِرْ لَنَا\nإِنَّكَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', 'التحريم  ٨', '66:8', 'نور مغفرة جمعة'),
)
WRITE_SYSTEM = ('أنت كاتب عربي بارع. تكتب كلامًا قصيرًا جميلًا يُكتب على صورة، بالعربي الفصيح السليم، '
                'وتكتب الكلام وحده بلا شرح ولا ترقيم ولا علامات تنصيص.')
WRITE_ASK = {
    'دعاء عام': 'اكتب دعاءً عامًّا {about}. ابدأ الدعاء بـ«اللهم». لا تقتبس آيات ولا أحاديث، ولا تنسب أيّ كلام للنبي ﷺ ولا لغيره.',
    'غزل': 'اكتب غزلًا عفيفًا راقيًا {about}.',
    'كلام طيب': 'اكتب كلامًا طيّبًا جميلًا يفرّح القلب {about}.',
    'شعر': 'اكتب بيتين من الشعر العربي موزونين مقفّيين {about}، كلّ شطر في سطر.',
    'حكمة': 'اكتب حكمة بليغة {about}.',
    'تهنئة': 'اكتب تهنئة جميلة {about}.',
}
WRITE_FORM = 'السطر الأوّل عنوان من كلمتين إلى ثلاث، وبعده سطران أو ثلاثة أسطر قصيرة (وللشعر أربعة أشطر)، كلّ سطر لين ستّ كلمات.'
MOST_LINES = 5     # a title and four lines (a poem's two verses): a picture, not a blackboard («مش صوره صارت صبوره»)
LINE_WORDS = 6     # a line as WRITE_FORM asks for it: an answer written as one long line is cut into lines this long
ARABIC_ONLY = 'اكتب بالحروف العربية وحدها، وكلّ سطر في سطر جديد.'   # the second ask, after an answer that could not be used
# 3 Dec: the ghazal for his wife was refused twice on the one-box page, and the message still sent him to a button the
# page no longer has. Now it points to what the page has: the request again, or the words themselves between « ».
WORDS_MISSED = 'المحرّر ما كتب كلام عربي مضبوط هالمرّة: أرسل الطلب مرّة ثانية، أو اكتب الكلام نفسه بين « ».'
QUOTING = ('﴿', 'قال تعالى', 'قال الله', 'قال رسول', 'قال النبي', 'صلى الله عليه', 'رواه', 'ﷺ')   # a general prayer quotes no one
WRITER_WORDS = 220
_writer_lock = threading.Lock()   # the scene and the words share one writer on one card
_dua_turn = 0


def pick_dua(topic='', idea=''):
    """A verse supplication for the topic, or else the picture's idea (their words matched loosely), the next one each
    time -> title, lines, where. Only the topic names the title."""
    import re
    global _dua_turn
    topic = (topic or '').strip()
    said = [w for w in re.findall(r'[ء-ي]+', topic or idea or '') if len(w) > 2]

    def hits(entry):
        return sum(1 for key in entry[3].split() if any(key in w or w in key for w in said))

    best = max(hits(e) for e in QURAN_DUAS)
    pool = [e for e in QURAN_DUAS if hits(e) == best] if best else list(QURAN_DUAS)
    lines, where, _, _ = pool[_dua_turn % len(pool)]
    _dua_turn += 1
    title = f'دعاء {topic}' if topic and len(topic) <= 24 else 'دعاء'
    return f'{title}\n{lines}\n{where}'


def tidy_words(text):
    """The writer's answer as lines for the picture: no numbering, bullets, quotes or Latin lines; MOST_LINES at most.
    An answer that came as one long line is cut where its sentences end, or else every LINE_WORDS words."""
    import re
    lines = []
    for line in (text or '').splitlines():
        line = re.sub(r'^[\s\-–—•*#\d٠-٩.:)(]+', '', line)
        line = re.sub(r'[*_#"“”«»]', '', line).strip()
        if line and not re.search(r'[A-Za-z]', line):
            lines.append(line)
    if len(lines) == 1 and len(lines[0].split()) > LINE_WORDS:
        parts = [p.strip() for p in re.split(r'(?<=[،؛.!؟,])\s+', lines[0]) if p.strip()]
        if len(parts) == 1:
            words = lines[0].split()
            parts = [' '.join(words[i:i + LINE_WORDS]) for i in range(0, len(words), LINE_WORDS)]
        lines = [p.rstrip('،؛,') for p in parts]
    return '\n'.join(lines[:MOST_LINES])


def usable(text, kind):
    """At least a title and a line, all Arabic; a general prayer that quotes or attributes is not used."""
    if len(text.splitlines()) < 2:
        return False
    return not (kind == 'دعاء عام' and any(mark in text for mark in QUOTING))


def writer_says(ask, tokens=WRITER_WORDS):
    """The writer's own words (not a scene): a short answer, sampled, on its card."""
    import torch
    model, processor = _writer
    messages = [{'role': 'system', 'content': [{'type': 'text', 'text': WRITE_SYSTEM}]},
                {'role': 'user', 'content': [{'type': 'text', 'text': ask}]}]
    inputs = processor.apply_chat_template(messages, add_generation_prompt=True, tokenize=True, return_dict=True,
                                           return_tensors='pt', enable_thinking=False).to(model.device)
    with _writer_lock, torch.no_grad():
        out = model.generate(**inputs, max_new_tokens=tokens, do_sample=True, temperature=0.8, top_p=0.9,
                             repetition_penalty=WRITER_REPEAT)
    return processor.decode(out[0, inputs['input_ids'].shape[1]:], skip_special_tokens=True)


KIND_HINTS = (   # the idea's words, when the writer names no kind (and in the drawn stand-in, which has no writer)
    ('دعاء من القرآن', 'جمعة جمعه مسجد صلاة صلاه رمضان قرآن قران حج عمرة عمره كعبة كعبه دعاء'),
    ('تهنئة', 'عيد زواج عرس تخرج مولود مبروك ميلاد نجاح'),
    ('غزل', 'حبيب حبيبتي زوجتي عشق غرام ورد وردة ورده ورود'),
    ('شعر', 'صحراء خيل صقر قمر نخل بادية بحر غروب'),
    ('حكمة', 'طريق صبر كتاب شيخ جبل'),
)
CHOOSE_ASK = ('هذه فكرة صورة: «{idea}». أيّ نوع من الكلام يناسب أن يُكتب عليها؟ اختر واحدًا فقط من هذه، '
              'واكتب اسمه كما هو بلا أيّ كلام آخر: ' + '، '.join(KINDS) + '.')


def hinted_kind(text):
    """The kind the idea's own words point to (whole words, a leading «ال» «وال» or «ل» aside), or «كلام طيب»."""
    import re
    words = re.findall(r'[ء-ي]+', text or '')
    said = set(words) | {re.sub(r'^(?:و|ف)?(?:بال|لل|كال|ال|ل)', '', w) for w in words}
    for kind, keys in KIND_HINTS:
        if said & set(keys.split()):
            return kind
    return 'كلام طيب'


def choose_kind(idea, topic=''):
    """The kind of words that suits the picture, the writer's choice among KINDS (the idea's words if it names none)."""
    about = ' '.join(f'{topic or ""} {idea or ""}'.split())[:300]
    if not about:
        raise ValueError('اكتب فكرة الصورة أول، عشان أختار الكلام اللي يناسبها.')
    if FAKE:
        return hinted_kind(about)
    load()
    answer = writer_says(CHOOSE_ASK.format(idea=about), 24)
    named = sorted((answer.find(kind), kind) for kind in KINDS if kind in answer)
    return named[0][1] if named else hinted_kind(about)


def words_for(kind, topic='', idea=''):
    """The words for the page's choice: AUTO picks the kind from the idea first."""
    return compose(choose_kind(idea, topic) if kind == AUTO else kind, topic, idea)


def compose(kind, topic='', idea=''):
    """The words for the picture, first line the title: a verse for «دعاء من القرآن», the writer's for the rest.
    `idea` (the picture's own idea) makes them suit the picture when no topic is given."""
    topic = (topic or '').strip()
    idea = ' '.join((idea or '').split())[:200]
    if kind not in KINDS:
        raise ValueError('اختر نوع الكلام أول.')
    if kind == KINDS[0]:
        return pick_dua(topic, idea)
    if FAKE:
        return f'{kind}{" " + topic if topic else ""}\nسطر أول من الكلام\nوسطر ثاني بعده'
    load()
    about = f'عن: {topic}' if topic else (f'يناسب صورة فيها: {idea}' if idea else '')
    ask = ' '.join(WRITE_ASK[kind].format(about=about).split()) + ' ' + WRITE_FORM
    for i in range(2):
        said = writer_says(ask if i == 0 else f'{ask} {ARABIC_ONLY}')
        text = tidy_words(said)
        if usable(text, kind):
            return text
        say(f'words not usable ({kind}, try {i + 1}): {said[:240]!r}')   # why, for the next fix
    raise ValueError(WORDS_MISSED)


# 3 Dec, the owner: «الطلب من مكان واحد… انا فقط مثال اطلب صوره وعليها كلام مثل دعاء او غزل… مش من 10 اماكن ليش معقد
# الامور»، and on typefaces: «اذا طلب الي يكتب خط كذا او كذا ويكون الخط واحد رئيسي الي هو خط الرقعه». One box: the
# request itself says what the picture is and, when it wants them, which words, in which typeface, at which size.
ARABIC = 'ء-ي'
KIND_SAID = (    # (kind, the request's words that ask for it), the first match wins
    ('دعاء عام', 'دعاء عام|دعاء من عندك'),
    (KINDS[0], 'دعاء|ادعية|أدعية|آية|اية|آيات|ايات'),
    ('غزل', 'غزل|غزلية|غزليه'),
    ('شعر', 'شعر|قصيدة|قصيده|أبيات|ابيات'),
    ('حكمة', 'حكمة|حكمه'),
    ('تهنئة', 'تهنئة|تهنئه|تهنيئة|معايدة|معايده|تبريكات'),
    ('كلام طيب', 'كلام طيب|كلمة طيبة|كلمه طيبه|كلام حلو'),
)
ANY_WORDS = 'كلام|كتابة|كتابه|مكتوب|عبارة|عباره'   # words wanted, their kind left to the studio
FONT_SAID = (    # (typeface, how a request names it after «خط»), the first match wins
    ('2 رقعة عريضة', 'رقعة عريضة|رقعه عريضه|رقعة عريض|رقعه عريض'),
    ('1 رقعة', 'رقعة|رقعه'),
    ('3 نستعليق', 'نستعليق|فارسي'),
    ('4 نسخ قديم', 'نسخ|قرآني|قراني|مصحف'),
    ('5 كاتبة', 'كاتبة|كاتبه'),
    ('7 كوفي عريض', 'كوفي عريض'),
    ('8 كوفي حديث', 'كوفي حديث'),
    ('6 كوفي مزخرف', 'كوفي'),
    ('9 ملصق', 'ملصق'),
    ('14 مدوّر عريض', 'مدور عريض|مدوّر عريض'),
    ('10 مدوّر', 'مدور|مدوّر'),
    ('11 مرح', 'مرح'),
    ('12 مضغوط', 'مضغوط'),
    ('13 عريض حديث', 'عريض حديث|عريض'),
    ('15 أنيق', 'أنيق|انيق'),
    ('16 ثقيل', 'ثقيل'),
)
NOT_HERE = 'ديواني|ثلث|مغربي|فاطمي'   # well-known hands the sheet has not: said so, and written in Ruqaa
SIZE_SAID = (('طولي (جوال)', 'طولي|طوليه|طولية|عمودي|عموديه|ستوري|ستوريز|للجوال|حالة واتساب|حاله واتساب'),
             ('عرضي', 'عرضي|عرضيه|عرضية|أفقي|افقي|بانر|غلاف'))
COUNT_SAID = ((2, 'صورتين|ثنتين|2 صور|٢ صور'), (3, 'ثلاث صور|3 صور|٣ صور'), (4, 'أربع صور|اربع صور|4 صور|٤ صور'))
LAST_SAID = 'آخر صورة|اخر صورة|آخر صوره|اخر صوره|الصورة الأخيرة|الصورة الاخيرة|الصوره الاخيره|الصوره الأخيره'
TOPIC_STOPS = {'بخط', 'خط', 'بالخط', 'الخط', 'مقاس', 'بمقاس', 'حجم', 'صورة', 'صوره', 'صور', 'صورتين', 'على', 'عليها',
               'عليه', 'فوق', 'تحت', 'مع'}   # «غزل مع تنظيف الصوره»: after «مع» the picture again, not what the words are about
# 3 Dec: «اكتب كلام غزل مع تنظيف الصوره» reached the scene writer as «اكتب كلام» («write words»), and the painter drew
# made-up letters under the owner's words. The words that ask for writing never go to the writer: they are taken off
# either side of the picture's idea, and an idea that was nothing else becomes the photo as it is, or a quiet picture.
ASK_WORDS = {'مع', 'اكتب', 'أكتب', 'اكتبلي', 'حط', 'ضيف', 'اضف', 'أضف', 'لي', 'عليها', 'عليه', 'فيها', 'مكتوب', 'كلام',
             'كلمات', 'كتابة', 'كتابه', 'عبارة', 'عباره'}
SAME_PHOTO = 'الصورة نفسها كما هي، بالشخص نفسه ووجهه ولبسه ومكانه'
QUIET_PICTURE = 'صورة جميلة هادئة تناسب {}'
QUOTED = r'«([^»]+)»|"([^"]+)"|“([^”]+)”'


def said(pattern, text):
    """Where the request says one of `pattern`'s words as a word of its own (a leading و ف ب ل or «ال» aside)."""
    import re
    return re.search(rf'(?<![{ARABIC}])(?:[وفبل]?(?:ال)?)(?:{pattern})(?![{ARABIC}])', text or '')


def drop_asking(text, at_end):
    """`text` without the words that ask for writing at its end (`at_end`) or at its start: «…مع كلام»، «اكتب عليها…»."""
    words = text.split()

    def asking(word):
        word = word.strip('،,.')
        return word in ASK_WORDS or (word[:1] in 'وف' and word[1:] in ASK_WORDS)
    while words and asking(words[-1 if at_end else 0]):
        words.pop(-1 if at_end else 0)
    return ' '.join(words)


def topic_after(text):
    """What the words are about: the few words after the kind («غزل لزوجتي»، «دعاء يوم الجمعة»), up to a stop.
    -> (topic, where it ends in `text`)"""
    import re
    words, end = [], 0
    for hit in re.finditer(r'\S+', re.split(r'[،,.!؟?:;\n«"“]', text, maxsplit=1)[0]):
        word = hit.group(0)
        rest = word[1:] if word.startswith('و') else ''
        if word in TOPIC_STOPS or rest in TOPIC_STOPS or rest.startswith('ال') or rest.startswith('علي') \
                or any(said(p, word) for _, p in SIZE_SAID) or len(words) == 4:
            break
        words.append(word)
        end = hit.end()
    return ' '.join(words), end


ASKED_ON = r'\s*و?(?:(?:مكتوب|اكتب|أكتب)\s+)?(?:عليها|عليه|فيها)\s*$'   # «…وعليها» before the kind of words
FONT_PHRASE = r'\s*و?ب?(?:ال)?خط\s+(?:رقم\s*)?(?:[0-9٠-٩]{1,2}|(?:ال)?[ء-ي]+(?:\s+(?:عريض|عريضة|عريضه|حديث))?)'


def pick_font(request):
    """The typeface a request names after «خط», by name or by its number on the sheet; Ruqaa otherwise. -> (font, note)"""
    import re
    hit = re.search(rf'(?<![{ARABIC}])و?ب?(?:ال)?خط(?![{ARABIC}])\s*(?:رقم\s*)?(.{{0,30}})', request or '')
    if not hit:
        return DEFAULT_FONT, ''
    after = hit.group(1)
    number = re.match(r'([0-9٠-٩]{1,2})(?![0-9٠-٩])', after)
    if number:
        named = [f for f in FONTS if f.split()[0] == str(int(number.group(1)))]
        return (named[0], '') if named else (DEFAULT_FONT, f' ما عندي خط رقم {number.group(1)}، كتبته بالرقعة.')
    for font, pattern in FONT_SAID:
        if said(pattern, after):
            return font, ''
    missing = said(NOT_HERE, after)
    return DEFAULT_FONT, (f' ما عندي الخط {missing.group(0).strip()}، كتبته بالرقعة.' if missing else '')


def understand(request):
    """One request in the owner's words -> what to draw and write: idea (for the writer of the scene), kind and topic
    of the words (or the words themselves, given between «» or after «مكتوب عليها:»), typeface, size, count, and
    whether the words go on the latest picture instead of a new one."""
    import re
    request = (request or '').strip()
    words, idea = '', request
    given = [next(g for g in m if g) for m in re.findall(QUOTED, request)]
    colon = re.search(r'و?(?:مكتوب|اكتب|أكتب)\s+(?:عليها|عليه)\s*:\s*(.+)$', request, flags=re.S)
    if given:
        words = '\n'.join(given)
        idea = re.sub(ASKED_ON, '', re.sub(QUOTED, ' ', request).rstrip())
    elif colon:
        words = colon.group(1)
        idea = request[:colon.start()]
    words = '\n'.join(line.strip() for line in re.split(r'\s*[/\n]\s*', words) if line.strip())
    kind, topic = None, ''
    if not words:   # the kind of words and what about, taken out of the picture's idea («…وعليها غزل لزوجتي»)
        for name, pattern in KIND_SAID + ((AUTO, ANY_WORDS),):
            hit = said(pattern, request)
            if hit:
                kind, (topic, end) = name, topic_after(request[hit.end():])
                if name == AUTO:   # «عليها كلام عن الصبر»: what follows stays in the idea, which the writer reads
                    topic, end = '', 0
                before = drop_asking(re.sub(ASKED_ON, '', request[:hit.start()]), at_end=True)
                idea = f'{before} {request[hit.end() + end:]}'
                break
    style, note = pick_font(request)
    size = next((s for s, p in SIZE_SAID if said(p, request)), 'مربّع')
    count = next((n for n, p in COUNT_SAID if said(p, request)), 1)
    idea = re.sub(r'^[\s،,.]+|(?:\s+و)?[\s،,.]*$', '', ' '.join(re.sub(FONT_PHRASE, ' ', idea).split()))
    idea = re.sub(r'^[\s،,.و]+$', '', drop_asking(drop_asking(idea, at_end=True), at_end=False))
    # nothing but the asking («غزل لزوجتي»، «اكتب كلام غزل»): left empty, picture_idea() decides with the photos in hand
    return dict(idea=idea, kind=kind, topic=topic, words=words, style=style, note=note, size=size, count=count,
                last=bool(said(LAST_SAID, request)))


def picture_idea(ask, refs):
    """What the scene writer is asked to draw: the request's own picture, or, when it asked only for words, the photo
    as it is (with photos) or a quiet picture that suits the words; nothing when nothing was asked."""
    if ask['idea'] or not (ask['kind'] or ask['words']):
        return ask['idea']
    if refs:
        return SAME_PHOTO
    return QUIET_PICTURE.format(' '.join(filter(None, (ask['kind'] if ask['kind'] != AUTO else '', ask['topic']))) or 'الكلام')


def plan(prompt, refs, size, count, words='', place='فوق', style=DEFAULT_FONT, pending=False):
    """One request from the page, checked, with its scene written: everything paint() needs. The painter is always
    told to leave writing out (it reverses Arabic letters); the owner's words, if any, go on afterwards. `pending`:
    words the writer will write while the painter draws (the caller puts their Future in the job's 'words')."""
    global _scene
    prompt = (prompt or '').strip()
    words = (words or '').strip()
    if not prompt:
        raise ValueError('اكتب فكرة الصورة أول.')
    width, height = SIZES.get(size, SIZES['مربّع'])
    count = max(1, min(4, int(count or 1)))
    images = []
    for item in (refs or [])[:MAX_REFS]:
        from PIL import Image, ImageOps
        path = item[0] if isinstance(item, (list, tuple)) else item
        # a phone photo stands up by its EXIF note: the writer turns it so, and the painter and the face finder must too
        images.append(path if hasattr(path, 'size') else ImageOps.exif_transpose(Image.open(path)).convert('RGB'))
    load()
    idea = f'{prompt}\n\n{NO_WRITING}' + (f' {room(place, words, pending)}' if words or pending else '')
    faces = face_refs(images)
    people = find_people(images) if images else []
    t = time.time()
    _scene = ' '.join(filter(None, (face_line(faces, len(images)), write_scene(idea, images, (width, height)).strip(),
                                    NO_WRITING_SCENE)))
    if not FAKE:
        say(f'scene: {len(_scene.split())} words in {time.time() - t:.0f} s | face close-ups: '
            + (', '.join(f'{c.width}x{c.height} from photo {n}' for c, n in faces) or 'none')
            + f' | faces to keep: {", ".join(str(p["n"]) for p in people) or "none"}')
    return dict(scene=_scene, images=images, faces=[c for c, _ in faces], people=people, width=width, height=height,
                count=count, words=words, place=place, style=style)


def paint(job):
    """One image of a planned request -> its path."""
    seed = random.randrange(2 ** 31)
    if FAKE:
        image = _fake(job['scene'], job['width'], job['height'], seed, job['images'] + job.get('faces', []))
    else:
        t = time.time()
        image = draw(_pipe, job['scene'], job['width'], job['height'], seed, job['images'], faces=job.get('faces', ()))
        say(f'image {len(drawn()) + 1}: {time.time() - t:.0f} s | {usage()}')   # main memory must not climb image by image
        try:
            image = fix_faces(image, job.get('people', []), seed)
        except Exception as e:  # the picture as drawn is still a picture; the log says why its faces were not redrawn
            say(f'face pass failed: {type(e).__name__}: {str(e)[:160]}')
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f'om-{len(made()) + 1:03d}-{seed}.png'
    clean_copy(path).parent.mkdir(parents=True, exist_ok=True)
    image.save(clean_copy(path))
    words = job.get('words')
    if isinstance(words, Future):   # written on the writer's card while this was drawn on the other
        try:
            words = words.result()
        except ValueError as e:
            # nothing usable: once more now that the drawing is done (3 Dec: twice refused while the painter drew, then
            # the owner's «اكتب الكلام» wrote it at once); still nothing: the picture without words, the reason on the page
            words, why = '', str(e)
            if job.get('again'):
                try:
                    words = words_for(*job['again'])
                except ValueError as again:
                    why = str(again)
                except Exception as again:  # shown on the page: the picture is kept without words
                    why = f'ما انكتب الكلام: {type(again).__name__}: {str(again)[:160]}'
            if not words:
                job['missed'] = why
        except Exception as e:  # shown on the page: the picture is kept without words
            job['missed'], words = f'ما انكتب الكلام: {type(e).__name__}: {str(e)[:160]}', ''
        job['words'] = words
    if words:
        image = write_words(image, words, job.get('place', 'فوق'), job.get('style', DEFAULT_FONT))
    image.save(path)
    return str(path)


def reword(words, place='فوق', style=DEFAULT_FONT):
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


_helper = ThreadPoolExecutor(1)   # the writer's second job, the words, while the painter draws on the other card


def generate(prompt, refs, size, count, words='', place='فوق', style=DEFAULT_FONT):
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


HOW = ('اكتب طلبك كامل هني: شو الصورة، وإذا تبي عليها كلام قل نوعه (دعاء، غزل، شعر، تهنئة، حكمة) أو اكتبه بين « ». '
       'الخط رقعة إلا إذا قلت خط ثاني، والمقاس مربّع إلا إذا قلت طولي أو عرضي. الصورة تاخذ أقلّ من دقيقة.')
EXAMPLE = 'مثال: صورة بحر وجبال وقت الشروق وعليها غزل لزوجتي\nأو: اكتب على آخر صورة دعاء يوم الجمعة'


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

    def on_go(request, refs):
        """Said step by step: a silent page looks broken. Words asked for and not given: the scene first, then the
        writer writes the words on its card while the painter draws on the other (on 3 Dec the words were written
        before the scene, and the owner waited for both: «الي اريده يكون اسرع»)."""
        t = time.time()
        try:
            ask = understand(request)
            if ask['last']:   # «اكتب على آخر صورة …»: the words on the latest picture, nothing drawn
                if not (ask['words'] or ask['kind']):
                    raise ValueError('قل لي شو أكتب على آخر صورة: دعاء، غزل، شعر… أو الكلام نفسه بين « ».')
                yield gr.update(), counter(), 'المحرّر يكتب الكلام...', gr.update()
                reword(ask['words'] or words_for(ask['kind'], ask['topic'], ask['idea']), AUTO, ask['style'])
                yield gallery_now(), counter(), f'كتبت على آخر صورة في {round(time.time() - t)} ثانية.{ask["note"]}', gr.update()
                return
            pending = ask['kind'] is not None
            yield gr.update(), counter(), 'المخرج يكتب المشهد...', gr.update()
            job = plan(picture_idea(ask, refs), refs, ask['size'], ask['count'], ask['words'], AUTO, ask['style'], pending)
            if pending:
                job['again'] = (ask['kind'], ask['topic'], ask['idea'])
                job['words'] = _helper.submit(words_for, *job['again'])
            n = job['count']
            for i in range(n):
                also = ' والمحرّر يكتب الكلام معه' if isinstance(job['words'], Future) else ''
                yield gr.update(), counter(), f'الرسام يرسم {i + 1} من {n}{also}... (أقلّ من دقيقة للصورة)', job['scene']
                paint(job)
                yield gallery_now(), counter(), f'طلعت {i + 1} من {n}.', job['scene']
            missed = f' {job["missed"]}' if job.get('missed') else ''
            yield gallery_now(), counter(), f'طلعت {n} في {round(time.time() - t)} ثانية.{ask["note"]}{missed}', job['scene']
        except ValueError as e:
            yield gr.update(), counter(), str(e), gr.update()
        except Exception as e:  # shown on the page: the person at the page has no log to read
            yield gallery_now(), counter(), f'ما طلعت الصورة: {type(e).__name__}: {str(e)[:200]}', gr.update()

    def on_zip():
        return bundle() if made() else None  # an empty file to download helps nobody

    with gr.Blocks(title='استوديو الصور الخاص') as demo:
        gr.Markdown('# استوديو الصور الخاص', elem_id='om-title')
        gr.Markdown(HOW, elem_id='om-how')
        request = gr.Textbox(label='اطلب', lines=3, rtl=True, elem_id='om-prompt', placeholder=EXAMPLE)
        with gr.Accordion('صور شخصياتك (اختياري، لين ٤): عشان تبقى الشخصية نفسها', open=False, elem_id='om-refs-box'):
            refs = gr.Gallery(show_label=False, type='filepath', interactive=True, columns=4, height=180, elem_id='om-refs')
        go = gr.Button('ولّد', elem_id='om-go')
        note = gr.Markdown('', elem_id='om-note')
        count_md = gr.Markdown(counter(), elem_id='om-counter')
        gallery = gr.Gallery(label='صورك (الأحدث أول)', value=gallery_now(), columns=3, height=520, elem_id='om-gallery')
        with gr.Accordion('المشهد اللي كتبه المخرج (بالإنجليزي)', open=False, elem_id='om-scene-box'):
            scene = gr.Textbox(value=last_scene(), show_label=False, lines=8, interactive=False, elem_id='om-scene')
        with gr.Row():
            zip_btn = gr.Button('جهّز ملف فيه كل الصور', elem_id='om-zip')
            zip_file = gr.File(label='نزّل كل الصور', elem_id='om-zipfile')
        go.click(on_go, [request, refs], [gallery, count_md, note, scene])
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
