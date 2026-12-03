# Part of tests/om-images-studio.test.cjs: words on a picture, in the stand-in mode (no card).
import json
import sys

sys.path.insert(0, sys.argv[1])
import studio  # noqa: E402
from PIL import Image, ImageChops  # noqa: E402

r = {'runs': studio.runs('عيد الاتحاد ٥٤ في 2026'), 'latin': studio.runs('Happy Eid عيد مبارك')}
try:
    studio.font_file('1 رقعة')
    studio.font_file('9 ملصق')
except Exception as e:  # no network for the typeface: the test says so and skips
    print(json.dumps({'offline': str(e)}))
    sys.exit(0)
base = Image.new('RGB', (1024, 1024), (90, 120, 160))
done = studio.write_words(base, 'دعاء الجمعة\nاللَّهُمَّ اجْعَلْ خَيْرَ أَعْمَالِنَا', 'فوق', '1 رقعة')
box = ImageChops.difference(done, base).getbbox()
r['top'] = [list(done.size), box[1] < 120, box[3] < 1024 * 0.42]
plain = Image.new('RGB', (768, 1344), (60, 90, 70))
low = studio.write_words(plain, 'عيد الاتحاد ٥٤', 'تحت', '9 ملصق')
r['bottom'] = ImageChops.difference(low, plain).getbbox()[1] > 1344 * 0.6
r['same_when_empty'] = studio.write_words(base, '  ') is base
a = studio.generate('صورة الكعبة وقت الجمعة', None, 'مربّع', 1, 'دعاء الجمعة', 'فوق', '1 رقعة')
written, clean = Image.open(a[0]), Image.open(studio.clean_copy(a[0]))
r['clean_kept'] = ImageChops.difference(written, clean).getbbox() is not None
r['room'] = 'لعنوان يُضاف بعدين' in studio.last_scene()
w = studio.reword('جمعة مباركة', 'تحت', '9 ملصق')
r['reword'] = [w.endswith('-w.png'), studio.made()[-1].name == w.replace('\\', '/').rsplit('/', 1)[-1], len(studio.drawn()), studio.counter()]
try:
    studio.reword('  ')
except ValueError as e:
    r['reword_empty'] = str(e)
quran = studio.font_file('4 نسخ قديم')
r['fallback'] = [studio.covers('دعاء', studio.font_file('1 رقعة')), studio.covers('لَا إِلَٰهَ', quran)]
many = studio.write_words(base, 'دعاء\nسطر أول\nسطر ثاني\nسطر ثالث\nسطر رابع', 'فوق', '12 مضغوط')
r['many'] = ImageChops.difference(many, base).convert('L').point(lambda v: 255 if v > 70 else 0).getbbox()[3] < 1024 * 0.34  # the letters, not the soft shade
print(json.dumps(r, ensure_ascii=False))
