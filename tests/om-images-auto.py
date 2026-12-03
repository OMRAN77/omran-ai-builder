# The studio's own choices (3 Dec): the kind of words, their place on the picture, and the words written while the
# painter draws. Run by om-images-studio.test.cjs with the studio folder as the first argument and OM_IMAGES_FAKE=1.
import json
import sys
from concurrent.futures import Future

sys.path.insert(0, sys.argv[1])
import numpy as np
from PIL import Image, ImageChops
import studio

r = {}
r['kinds'] = [studio.choose_kind(i) for i in ('مسجد يوم الجمعة', 'عرس أخوي', 'وردة حمراء لزوجتي', 'صقر في الصحراء', 'رجل يمشي')]
try:
    studio.choose_kind('', '')
except ValueError as e:
    r['no_idea'] = str(e)
dua = studio.words_for(studio.AUTO, '', 'مسجد يوم الجمعة').split('\n')
r['auto_dua'] = [dua[0], dua[-1]]
r['auto_ghazal'] = studio.words_for(studio.AUTO, 'لزوجتي', 'قارب في البحر').split('\n')[0]
r['room'] = studio.room(studio.AUTO, '', True) == studio.ROOM_MANY['فوق']


def picture(calm_top, calm_bottom, size=1024):
    """A smooth sky over `calm_top` of the height and `calm_bottom` under it, a busy scene between."""
    rnd = np.random.default_rng(7)
    a = np.zeros((size, size, 3), np.float32)
    a[:] = np.linspace(60, 200, size)[:, None, None]
    busy = rnd.integers(0, 255, (size // 8, size // 8, 3)).repeat(8, 0).repeat(8, 1)
    lo, hi = int(size * calm_top), size - int(size * calm_bottom)
    a[lo:hi] = busy[lo:hi]
    return Image.fromarray(a.astype(np.uint8))


sky, sea, noise, low = picture(0.55, 0), picture(0, 0.5), picture(0, 0), picture(0.25, 0)
r['places'] = [[p, round(reach, 2)] for p, reach in (studio.pick_place(sky), studio.pick_place(sea))]
r['busy'] = studio.pick_place(noise)[1] < studio.MIN_SHARE
words = 'بينك أنت ومغزى الورد\nلم يقل أن الحب يبدأ بالندى\nولا أن اللقاء بين ظلين يزهو\nبل في نضرة عين وصوت هادئ\nواستمر في ابتسام لا يفتر\nومن ختام بهدوء ما يبقى ذكرى'
try:
    studio.font_file('1 رقعة')
except OSError as e:
    r['offline'] = str(e)[:120]
if 'offline' not in r:
    def ink(image, base):
        """Where the letters are: what changed strongly (the soft shade behind them changes a picture by less)."""
        return ImageChops.difference(image, base).convert('L').point(lambda v: 255 if v > 70 else 0).getbbox()
    fixed, auto = ink(studio.write_words(low, words, 'فوق'), low), ink(studio.write_words(low, words, studio.AUTO), low)
    r['shrunk'] = [fixed[3] < 1024 * 0.34, auto[3] < fixed[3]]
    r['bottom'] = ink(studio.write_words(sea, words, studio.AUTO), sea)[1] > 1024 * 0.45

    # the words written meanwhile: a Future in the job, settled after the drawing
    job = studio.plan('قارب في البحر وقت الغروب', [], 'مربّع', 1, '', studio.AUTO, '1 رقعة', True)
    r['scene_room'] = studio.ROOM_MANY['فوق'] in job['scene']
    job['words'] = studio._helper.submit(studio.words_for, 'غزل', '', 'قارب في البحر')
    path = studio.paint(job)
    r['painted'] = [isinstance(job['words'], str), job['words'].split('\n')[0],
                    ImageChops.difference(Image.open(path).convert('RGB'), Image.open(studio.clean_copy(path)).convert('RGB')).getbbox() is not None]
    broken = Future()
    broken.set_exception(ValueError('المحرّر ما كتب'))
    job = studio.plan('قارب', [], 'مربّع', 1, '', studio.AUTO, '1 رقعة', True)
    job['words'] = broken
    path = studio.paint(job)
    r['missed'] = [job.get('missed'), job['words'],
                   ImageChops.difference(Image.open(path).convert('RGB'), Image.open(studio.clean_copy(path)).convert('RGB')).getbbox() is None]

    # refused while the painter drew: once more after the drawing, as the page's «اكتب الكلام» would
    def refused():
        f = Future()
        f.set_exception(ValueError('المحرّر ما كتب'))
        return f
    job = studio.plan('قارب', [], 'مربّع', 1, '', studio.AUTO, '1 رقعة', True)
    job['words'], job['again'] = refused(), ('غزل', '', 'قارب')
    path = studio.paint(job)
    r['again'] = [job.get('missed'), job['words'].split('\n')[0],
                  ImageChops.difference(Image.open(path).convert('RGB'), Image.open(studio.clean_copy(path)).convert('RGB')).getbbox() is not None]
    job = studio.plan('قارب', [], 'مربّع', 1, '', studio.AUTO, '1 رقعة', True)
    job['words'], job['again'] = refused(), ('ليس نوعًا', '', 'قارب')
    studio.paint(job)
    r['again_missed'] = [job.get('missed'), job['words']]
print(json.dumps(r, ensure_ascii=False))
