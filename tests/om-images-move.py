# The photo's own face moved onto a drawn face (4 Dec, «مغير ملامح الشخصيات»): lined up by the finder's five points,
# its colour brought to the drawing's, pasted inside an oval; refused for a head turned another way and for a face too
# small in its photo; in the face pass it goes before the painter's redraw. OpenCV's own warp and colour code run here
# (no face finder or matcher: their rows and prints are stood in for), so this needs Pillow, numpy and OpenCV. Run by
# om-images-studio.test.cjs with the studio folder as the first argument and OM_IMAGES_FAKE=1.
import json
import sys

sys.path.insert(0, sys.argv[1])
import numpy as np
from PIL import Image, ImageDraw
import studio

said = []
studio.say = said.append


def row(x, y, w, h, points):
    return np.array([x, y, w, h] + [v for p in points for v in p] + [0.9], np.float32)


# the drawn picture: a grey face, eyes 60 px apart; the photo: the same face at twice the size, a dark nose on warm skin
drawn = Image.new('RGB', (400, 400), (120, 120, 120))
face = row(150, 140, 100, 130, [(170, 180), (230, 180), (200, 210), (178, 240), (222, 240)])
photo = Image.new('RGB', (600, 600), (200, 150, 120))
ImageDraw.Draw(photo).rectangle([290, 310, 310, 330], fill=(20, 20, 20))
own = row(200, 180, 200, 260, [(240, 260), (360, 260), (300, 320), (256, 380), (344, 380)])

r = {}
moved, why = studio.move_face(drawn, face, photo, own)
nose, cheek = moved.getpixel((200, 212)), moved.getpixel((182, 222))
r['moved'] = [why, nose[0] < cheek[0] - 60, abs(sum(cheek) / 3 - 120) < 25,
              moved.getpixel((5, 5)) == drawn.getpixel((5, 5)), moved.getpixel((200, 110)) == drawn.getpixel((200, 110)),
              moved.getpixel((200, 300)) == drawn.getpixel((200, 300)), moved.size == drawn.size]
# the head turned: one eye far from where the drawn face has it
turned = row(200, 180, 200, 260, [(240, 260), (330, 300), (300, 320), (256, 380), (344, 380)])
gone, why = studio.move_face(drawn, face, photo, turned)
r['turned'] = [gone, why]
# a face of a few pixels in its photo: enlarged six times it would be a blur
tiny = row(290, 290, 17, 22, [(295, 296), (305, 296), (300, 301), (296, 306), (304, 306)])
r['tiny'] = list(studio.move_face(drawn, face, photo, tiny))

# in the face pass the photo face goes first, and the painter is not called when it is kept
studio.detect_faces = lambda image: [face]
studio.face_print = lambda image, at: image.getpixel((200, 212))
studio.likeness = lambda a, b: 1 - sum(abs(x - y) for x, y in zip(a, b)) / 765
painted = []
person = {'n': 1, 'close': photo, 'print': (0, 0, 0), 'photo': photo, 'row': own}
said[:] = []
fixed = studio.fix_faces(drawn, [person], 3, redraw=lambda crop, close, s: painted.append(s) or crop)
r['pass'] = [said[:], painted[:], fixed.getpixel((200, 212)) == nose]
# a head turned another way: the log says why, and the painter redraws it instead
said[:] = []
studio.fix_faces(drawn, [dict(person, row=turned)], 3, redraw=lambda crop, close, s: painted.append(s) or close.resize(crop.size))
r['turned_pass'] = [said[:], painted]
print(json.dumps(r))
