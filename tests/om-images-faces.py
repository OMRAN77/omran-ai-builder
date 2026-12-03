# The face close-ups (3 Dec, «الشكل تغير الملامح»): a person's photo also reaches the painter as a close-up of the face,
# named first in the scene. OpenCV's finder is stood in for here (no one's photo belongs in a public repository; the
# real finder was run on real photos by hand), so this needs Pillow and numpy only. Also the words cut into lines when
# the writer answers in one long line. Run by om-images-studio.test.cjs with the studio folder as the first argument
# and OM_IMAGES_FAKE=1.
import io
import json
import sys
import types

sys.path.insert(0, sys.argv[1])
import numpy as np
from PIL import Image
import studio

said = []
studio.say = said.append
shown = {}   # what the stand-in finder reports for a photo, by its width


class Finder:
    def __init__(self, size):
        self.size = size

    def detect(self, bgr):
        assert bgr.shape[1::-1] == tuple(self.size), 'the finder is told the size it reads'
        rows = shown.get(self.size[0], [])
        return 1, (np.array([[x, y, w, h] + [0] * 10 + [0.95] for x, y, w, h in rows], np.float32) if rows else None)


sys.modules['cv2'] = types.SimpleNamespace(FaceDetectorYN=types.SimpleNamespace(create=lambda model, cfg, size, *a: Finder(size)))
import huggingface_hub
huggingface_hub.hf_hub_download = lambda repo, name, revision=None: f'{repo}/{name}@{revision}'

r = {}
waist = Image.new('RGB', (800, 1000), (90, 60, 40))     # a waist-up photo: the face 150 px of 800
shown[800] = [(320, 120, 150, 180)]
r['one'] = studio.find_face(waist)
close = studio.face_refs([waist])
r['close'] = [close[0][0].size, close[0][1]] if close else None
selfie = Image.new('RGB', (600, 700), (90, 60, 40))     # a selfie: the face is already most of it
shown[600] = [(150, 160, 330, 360)]
r['selfie'] = [bool(studio.find_face(selfie)), studio.face_refs([selfie])]
pair = Image.new('RGB', (900, 600))                     # two people of like size: no one face to keep
shown[900] = [(100, 100, 120, 140), (600, 110, 110, 130)]
r['pair'] = studio.find_face(pair)
crowd = Image.new('RGB', (1000, 800))                   # one person, and someone small far behind
shown[1000] = [(400, 200, 200, 230), (50, 50, 20, 22)]
r['behind'] = studio.find_face(crowd)
big = Image.new('RGB', (3000, 4000))                    # a phone photo: read at 1024 px, the box back in its pixels
shown[768] = [(300, 150, 120, 140)]
r['big'] = studio.find_face(big)
r['three'] = studio.face_refs([waist, waist, waist])    # three photos: none
wide = Image.new('RGB', (2000, 400))                    # the face at the edge: the square stays inside the photo
shown[1024] = [(980, 10, 60, 60)]
r['edge'] = [studio.close_up(wide, studio.find_face(wide)).size]

# the scene names each close-up after the owner's photos, first
r['line'] = studio.face_line([(None, 1), (None, 2)], 2)
job = studio.plan('امرأة في ليلة قمرية', [waist], 'مربّع', 1)
r['job'] = [len(job['images']), [f.size for f in job['faces']], job['scene'].startswith('The second image is a close-up of the face of the same person as in the first image')]
r['plain'] = studio.plan('قارب في البحر', [], 'مربّع', 1)['faces']

# no finder on the machine: the photos alone, as before, and the log says so
sys.modules['cv2'] = types.SimpleNamespace()
said.clear()
r['no_finder'] = [studio.face_refs([waist]), said[:1]]

# a phone photo stands up by its EXIF note before anything reads it
raw = Image.new('RGB', (40, 20), (200, 0, 0))
exif = raw.getexif()
exif[0x0112] = 6                                          # "turn 90° clockwise to view"
buf = io.BytesIO()
raw.save(buf, 'JPEG', exif=exif)
buf.seek(0)
shown.clear()
r['exif'] = list(studio.plan('صورة', [buf], 'مربّع', 1)['images'][0].size)

# the words: an answer in one long line is cut into lines
r['one_line'] = studio.tidy_words('يا قمر الليل، أنت نور عيني وسكني، وفي قربك يطيب العمر ويحلو المساء')
r['no_marks'] = studio.tidy_words('يا قمر الليل أنت نور عيني وسكني وفي قربك يطيب العمر ويحلو المساء والسهر')
r['short'] = studio.tidy_words('ليلة قمرية')
# the face pass (3 Dec, «اذا صورتين يغير ملامح الوجه»): each drawn face paired with its owner, redrawn alone, kept only when nearer
from PIL import ImageDraw
def colour(image, row):
    return image.convert("RGB").getpixel((int(row[0] + row[2] / 2), int(row[1] + row[3] / 2)))
FACES = [np.array([200, 400, 120, 140] + [0] * 10 + [0.9], np.float32),   # left
         np.array([700, 380, 110, 130] + [0] * 10 + [0.9], np.float32),   # right
         np.array([480, 100, 30, 30] + [0] * 10 + [0.9], np.float32)]     # far away: too small to redraw
studio.detect_faces = lambda image: [r for r in FACES]
studio.face_print = colour
studio.likeness = lambda a, b: 1 - sum(abs(x - y) for x, y in zip(a, b)) / 765
picture = Image.new("RGB", (1024, 1024), (128, 128, 128))
d = ImageDraw.Draw(picture)
d.rectangle([200, 400, 320, 540], fill=(130, 110, 140))   # the left face drawn a little bluish
d.rectangle([700, 380, 810, 510], fill=(150, 100, 110))   # the right face drawn a little reddish
red = {"n": 1, "close": Image.new("RGB", (300, 300), (255, 0, 0)), "print": (255, 0, 0)}
blue = {"n": 2, "close": Image.new("RGB", (300, 300), (0, 0, 255)), "print": (0, 0, 255)}
asked, said[:] = [], []
def painter(crop, close, seed):
    asked.append([crop.size, close.getpixel((0, 0)), seed])
    return close.resize(crop.size)
fixed = studio.fix_faces(picture, [red, blue], 10, redraw=painter)
r["pass"] = [colour(fixed, FACES[0]), colour(fixed, FACES[1]), [a[1] for a in asked], [a[0] for a in asked], said[:],
             fixed.getpixel((5, 5)) == picture.getpixel((5, 5)), fixed.getpixel((1000, 1000)) == picture.getpixel((1000, 1000)),
             colour(fixed, FACES[2]) == colour(picture, FACES[2])]
said[:] = []
worse = studio.fix_faces(picture, [red], 10, redraw=lambda crop, close, seed: Image.new("RGB", crop.size, (0, 255, 0)))
r["worse"] = [list(worse.getdata()) == list(picture.getdata()), said[:]]
said[:] = []
like = picture.copy()
ImageDraw.Draw(like).rectangle([700, 380, 810, 510], fill=(250, 5, 5))   # drawn already like the photo
r["enough"] = [list(studio.fix_faces(like, [red], 10, redraw=painter).getdata()) == list(like.getdata()), said[:]]
r["pairs"] = [studio.best_pairs([[0.1, 0.9], [0.8, 0.2]]), studio.best_pairs([[0.3, 0.5, 0.1]]), studio.best_pairs([[0.2], [0.7]]), studio.best_pairs([])]
said[:] = []
studio.detect_faces = lambda image: []
r["none"] = [studio.fix_faces(picture, [red], 1, redraw=painter) is picture, said[:], studio.fix_faces(picture, [], 1) is picture]
print(json.dumps(r, ensure_ascii=False))
