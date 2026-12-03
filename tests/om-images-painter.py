# The light painter's own code (3 Dec) on a tiny random copy of FLUX.2-klein-4B, on the CPU: the pipeline built
# without its text reader, the scene read by the makers' reading, pictures from text and from reference images, the
# image network loaded one tensor at a time in half precision with its guard, and bfloat16 through light_attention.
# Run by om-images-studio.test.cjs with the studio folder and an empty folder for the tiny painter.
import json
import sys
from pathlib import Path

import torch
from PIL import Image
from tokenizers import Tokenizer, models, pre_tokenizers
from transformers import Qwen2TokenizerFast, Qwen3Config, Qwen3ForCausalLM
from diffusers import AutoencoderKLFlux2, FlowMatchEulerDiscreteScheduler, Flux2KleinPipeline, Flux2Transformer2DModel

sys.path.insert(0, sys.argv[1])
out = Path(sys.argv[2])
import studio

torch.manual_seed(0)
chars = list('abcdefghijklmnopqrstuvwxyz .,<>|_/') + ['<|im_start|>', '<|im_end|>', '<|endoftext|>', '<unk>']
tok = Tokenizer(models.WordLevel({c: i for i, c in enumerate(chars)}, unk_token='<unk>'))
tok.pre_tokenizer = pre_tokenizers.Split('', 'isolated')
tokenizer = Qwen2TokenizerFast(tokenizer_object=tok, unk_token='<unk>', pad_token='<|endoftext|>', eos_token='<|im_end|>')
tokenizer.chat_template = ("{% for m in messages %}<|im_start|>{{ m['role'] }}\n{{ m['content'] }}<|im_end|>\n{% endfor %}"
                           "{% if add_generation_prompt %}<|im_start|>assistant\n{% endif %}")
# 28 layers: the painter reads layers 9, 18 and 27
text_encoder = Qwen3ForCausalLM(Qwen3Config(vocab_size=len(chars), hidden_size=16, intermediate_size=32, num_hidden_layers=28,
                                            num_attention_heads=2, num_key_value_heads=1, head_dim=8)).eval()
vae = AutoencoderKLFlux2(block_out_channels=(8, 8), down_block_types=('DownEncoderBlock2D',) * 2,
                         up_block_types=('UpDecoderBlock2D',) * 2, layers_per_block=1, latent_channels=4, norm_num_groups=4)
transformer = Flux2Transformer2DModel(in_channels=16, num_layers=1, num_single_layers=1, attention_head_dim=16,
                                      num_attention_heads=2, joint_attention_dim=48, axes_dims_rope=(4, 4, 4, 4),
                                      timestep_guidance_channels=32, guidance_embeds=False)
Flux2KleinPipeline(scheduler=FlowMatchEulerDiscreteScheduler(), vae=vae, text_encoder=text_encoder, tokenizer=tokenizer,
                   transformer=transformer, is_distilled=True).save_pretrained(out)

studio.PAINTER = str(out)
studio.READER_TOKENS = 64
r = {}
pipe = studio.assemble(text_encoder, tokenizer, vae.eval(), transformer.eval())
r['reader_outside'] = pipe.text_encoder is None and studio._reader[0] is text_encoder
scene = 'a small boat at sunset, calm sea, warm light'
with torch.no_grad():
    r['read'] = list(studio.read_scene(scene, pipe._execution_device, torch.float32).shape)
first = studio.draw(pipe, scene, 128, 96, 1)
r['text'] = [list(first.size), first.mode, list(first.getdata()) == list(studio.draw(pipe, scene, 128, 96, 1).getdata())]
ref = Image.new('RGB', (300, 200), (200, 100, 50))
r['refs'] = [list(studio.draw(pipe, scene, 128, 128, 2, refs=[ref]).size),
             list(studio.draw(pipe, scene, 128, 128, 3, refs=[ref, ref.rotate(90, expand=True)]).size),
             # a face close-up after the photo, at its own size (3 Dec, «الشكل تغير الملامح»)
             list(studio.draw(pipe, scene, 128, 128, 4, refs=[ref], faces=[studio.close_up(ref, (120, 40, 40))]).size)]

# the face pass draws through the painter itself (3 Dec, «اذا صورتين يغير ملامح الوجه»): the face's square and its
# owner's close-up in, a FIX_PIXELS square out, pasted back
import numpy as np
calls, real_draw = [], studio.draw
def spy(*a, **k):
    calls.append([a[1][:24], a[2], a[3], len(k.get('refs') or [])])
    return real_draw(*a, **k)
studio.draw, studio._pipe, studio.FIX_PIXELS = spy, pipe, 64
face = np.array([30, 20, 60, 60] + [0] * 10 + [0.9], np.float32)   # above FIX_LEAST
studio.detect_faces, studio.face_print = (lambda image: [face]), (lambda image, row: (1,))
studio.likeness = lambda a, b: 0.0                     # never nearer: redrawn, and the picture kept as drawn
picture = real_draw(pipe, scene, 128, 128, 5)
kept = studio.fix_faces(picture, [{'n': 1, 'close': ref, 'print': (1,)}], 5)
r['face_pass'] = [calls, list(kept.getdata()) == list(picture.getdata())]
studio.draw = real_draw

half = studio.lean_load(Flux2Transformer2DModel, out / 'transformer', torch.float16)
studio.guard_half(half)
decoder = AutoencoderKLFlux2.from_pretrained(out / 'vae', torch_dtype=torch.float32).eval()
r['half'] = [list(studio.draw(studio.assemble(text_encoder, tokenizer, decoder, half), scene, 128, 96, 1).size),
             sorted({str(p.dtype) for p in half.parameters()})]

studio.LIGHT_ON.add('cpu')
studio.light_attention()
bf = studio.lean_load(Flux2Transformer2DModel, out / 'transformer', torch.bfloat16)
r['bf16'] = list(studio.draw(studio.assemble(text_encoder, tokenizer, decoder, bf), scene, 128, 96, 1).size)
r['hooks'] = len(studio._hooks)
print(json.dumps(r))
