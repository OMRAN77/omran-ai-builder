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
print(json.dumps(r, ensure_ascii=False))
