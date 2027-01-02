import com.omran.screenar.core.*;

import java.nio.file.*;
import java.util.*;

/** اختبار المنطق الخالص بلا أندرويد: java + هذا الملفّ. يشغّله tests/car-overlay.test.cjs والورك فلو. */
public class CoreTest {
    static int n;
    static void ok(boolean c, String what) { n++; if (!c) { System.err.println("FAIL: " + what); System.exit(1); } }
    static void eq(Object a, Object b, String what) { ok(Objects.equals(a, b), what + " — got: " + a + " expected: " + b); }

    static Label at(String en, String ar, int x, int y) {
        Box b = new Box(x, y, x + 100, y + 30);
        return new Label(1, en, ar, b, b, Label.LEFT, 1, 24, 0xFF000000, 0xFFFFFFFF);
    }
    static List<Box> boxes(Label... ls) { List<Box> r = new ArrayList<>(); for (Label l : ls) r.add(l.ink); return r; }

    public static void main(String[] a) throws Exception {
        rules();
        motion();
        glossary(a[0]);
        flicker();
        opening();
        colors();
        placement();
        ground();
        asker();
        veil();
        sightings();
        rows();
        System.out.println("core ok: " + n);
    }

    static void rules() {
        for (String s : new String[]{"Settings", "Lane keeping assist", "Off", "Tire pressure 36 psi"}) ok(TextRules.isEnglish(s), s);
        for (String s : new String[]{"الإعدادات", "تفعيل Bluetooth", "23", "°C", ""}) ok(!TextRules.isEnglish(s), s);
        for (String s : new String[]{"设置", "家", "去公司 12分钟", "WLAN设置"}) ok(TextRules.isChinese(s) && TextRules.isForeign(s) && !TextRules.keepAsIs(s), "chinese " + s);
        for (String s : new String[]{"Settings", "الإعدادات 设置", "ひらがな設定", "설정 中", "23", ""}) ok(!TextRules.isChinese(s), "not chinese " + s);
        ok(TextRules.keepAsIs("简体中文") && TextRules.keepAsIs("粤B·12345"), "a language name and a number plate stay");
        for (String s : new String[]{"45 km/h", "230V", "12.5 kWh/100km", "36 psi", "ESP", "V2L", "BYD", "iPhone", "LC0CE4CB1R0123456", "https://byd.com", "a@b.com", "5G", "10:30 AM", "80%"})
            ok(TextRules.keepAsIs(s), "keep " + s);
        for (String s : new String[]{"Lane keeping assist", "Charging", "Tire pressure 36 psi", "DRIVE", "Auto-hold", "Keep 50 km/h limit"}) ok(!TextRules.keepAsIs(s), "translate " + s);
        eq(TextRules.forMachine("DRIVING  ASSISTANCE"), "Driving assistance", "caps");
        eq(TextRules.forMachine("Lane Assist"), "Lane Assist", "mixed case untouched");
    }

    static Label at(String t, int y) { return new Label(1, t, "ع", new Box(600, y, 800, y + 36), new Box(600, y, 1200, y + 36), Label.LEFT, 1, 24, 0xFF000000, 0xFFFFFFFF); }

    static void motion() {
        LabelStore st = new LabelStore();
        Label open = at("Lane", 300), under = at("Lane", 300);
        open.style = "open"; under.style = "under";
        st.update(Arrays.asList(open), Arrays.asList(open.ink), 0);
        eq(st.update(Arrays.asList(under), Arrays.asList(under.ink), 50), false, "same look is not redrawn");
        eq(st.shown().get(0).style, "under", "but its colour is now checked as the one behind a dialog");
        Flow f = new Flow(1, new Box(576, 100, 1920, 990));
        f.sample(1000, 0, 0);
        f.sample(1025, 0, 0);
        eq(f.active(1030), false, "still");
        eq(f.sample(1050, 0, -20), true, "moved");
        f.sample(1075, 0, -40);
        f.sample(1100, 0, -60);
        eq(Math.round(f.at(1116)[1]), -73, "drawn where the row is now, not where it was last asked");
        eq(Math.round(f.at(1087)[1]), -50, "between two answers");
        eq(Math.round(f.at(5000)[1]), -100, "never runs far ahead of the last answer");
        Flow slow = new Flow(1, new Box(0, 0, 900, 900));
        slow.sample(1000, 0, 0); slow.sample(1100, 0, -50); slow.sample(1200, 0, -100);
        eq(Math.round(slow.at(1300)[1]), -150, "an app that answers slowly is predicted further ahead");
        eq(Math.round(slow.at(9000)[1]), -175, "but not endlessly");
        f.sample(1125, 0, -60);
        eq(Math.round(f.at(1140)[1]), -60, "stopped: no overshoot");
        eq(f.active(1200), true, "still counts as moving just after"); eq(f.active(1100 + Flow.SETTLE_MS), false, "settled");
        Label row = at("Lane", 300);
        row.flow = f;
        eq(row.now(f.at(1140)).ink, new Box(600, 240, 800, 276), "the label goes with its list");
        eq(row.now(f.at(1140)).now(f.at(1140)).ink, new Box(600, 240, 800, 276), "once, not twice");
        eq(Flow.shift(300, 336, 280, 316, 100, 990), -20, "whole row");
        eq(Flow.shift(110, 146, 100, 126, 100, 990), -20, "cut by the top edge: its bottom tells");
        eq(Flow.shift(960, 990, 940, 976, 100, 990), -20, "entered from the bottom: its top tells");
        eq(Flow.shifted(new Box(0, 100, 50, 130), new Box(0, 90, 50, 120)), true, "moved up");
        eq(Flow.shifted(new Box(0, 100, 50, 130), new Box(0, 100, 80, 130)), false, "its text grew");
        eq(Flow.shifted(new Box(0, 100, 50, 130), new Box(0, 100, 50, 118)), false, "the edge cut it");
        LabelStore mv = new LabelStore();
        Label a = at("Lane", 300), b = at("On", 340), side = at("Vehicle", 20);
        a.flow = b.flow = f;
        mv.update(Arrays.asList(a, b, side), boxes(a, b, side), 0);
        Label a2 = at("Lane", 330), on2 = at("On", 440), other = at("Blind", 345);
        a2.flow = on2.flow = other.flow = f;
        mv.moving(Arrays.asList(a2, on2), f, 50);
        ok(mv.shown().contains(a) && mv.shown().contains(side), "a known row keeps its exact place while the list moves");
        ok(mv.shown().contains(on2) && mv.shown().contains(b), "a second identical row is added");
        mv.moving(Arrays.asList(other), f, 60);
        ok(mv.shown().contains(other) && !mv.shown().contains(b), "another row took its place");
        mv.update(Arrays.asList(a2, on2, other), boxes(a2, on2, other), 1500);
        ok(mv.shown().contains(side), "a long drag reads the list alone: what stands beside it survives its first missing read");
        mv.update(Arrays.asList(a2, on2, other), boxes(a2, on2, other), 1500 + LabelStore.GRACE_MS);
        ok(!mv.shown().contains(side), "but not its second");
    }

    static void glossary(String file) throws Exception {
        Glossary g = new Glossary();
        g.put("Level #", "المستوى #");
        g.put("Bluetooth", "بلوتوث");
        g.put("Off", "إيقاف");
        g.put("# of #", "# من #");
        eq(g.find("LEVEL 3"), "المستوى 3", "number template");
        eq(g.find(" bluetooth: "), "بلوتوث:", "colon kept");
        eq(g.find("Bluetooth: Off"), "بلوتوث: إيقاف", "parts");
        eq(g.find("Bluetooth…"), "بلوتوث…", "ellipsis kept");
        eq(g.find("3 of 12"), "3 من 12", "two numbers keep order");
        eq(g.find("Bluetooth: Banana"), null, "half a translation is refused");
        eq(g.find("Banana"), null, "unknown");
        eq(g.exact("Bluetooth"), "بلوتوث", "exact"); eq(g.exact("Bluetooth: Off"), null, "a product name is never assembled from parts");
        eq(Glossary.key("Wi\u2011Fi"), Glossary.key("Wi-Fi"), "non-breaking hyphen is a hyphen");
        eq(Glossary.template("Range 420 km", "المدى 420 كم"), "المدى # كم", "mt template");
        eq(Glossary.template("Range 420 km", "المدى"), null, "lost number refused");

        g.put("Connected via *", "متصل عبر *");
        g.put("Open *", "فتح *");
        g.put("* used of *", "استُخدم * من *");
        g.put("# processes and # services", "# عمليات و# خدمات");
        eq(g.find("Connected via Omran Phone"), "متصل عبر \u2066Omran Phone\u2069", "a device name stays");
        eq(g.find("Connected via Bluetooth"), "متصل عبر بلوتوث", "a known word inside is translated");
        eq(g.find("Open Bluetooth"), "فتح بلوتوث", "short form, known word");
        eq(g.find("Open the door slowly"), null, "short form never half-translates");
        eq(g.find("1.2 GB used of 32 GB"), "استُخدم \u20661.2 GB\u2069 من \u206632 GB\u2069", "sizes");
        eq(g.find("12 processes and 3 services"), "12 عمليات و3 خدمات", "numbers without a name");
        ok(TextRules.keepAsIs("Français (Canada)") && TextRules.keepAsIs("Android Auto"), "language names stay");

        g.put("Speed", "السرعة");
        eq(g.find("Speed 80 km/h"), "السرعة \u206680 km/h\u2069", "value keeps its unit");
        eq(g.find("Speed: 80 km/h"), "السرعة: \u206680 km/h\u2069", "value after a colon");
        eq(g.find("Speed 80 bananas"), null, "a word is not a unit");
        eq(Glossary.template("Sends an alert", "يرسل تنبيه تنبيه الآن"), "يرسل تنبيه الآن", "stutter removed");

        Glossary real = new Glossary();
        real.load(new String(Files.readAllBytes(Paths.get(file).resolveSibling("byd-settings.tsv")), "UTF-8"));
        String tsv = new String(Files.readAllBytes(Paths.get(file)), "UTF-8");
        real.load(tsv);
        ok(real.size() > 1200, "glossary size " + real.size());
        eq(real.find("Couldn’t connect"), "تعذّر الاتصال", "curly apostrophe");
        eq(real.find("Please turn off BOSS exclusive mode and try again"), "يرجى إيقاف الوضع الحصري BOSS والمحاولة مرة أخرى", "byd file");
        eq(real.find("Lane Keeping Assist"), "المساعدة في البقاء بالمسار", "real entry");

        // ما ظهر صينيًّا في فيديو السيارة
        real.load(new String(Files.readAllBytes(Paths.get(file).resolveSibling("chinese.tsv")), "UTF-8"));
        for (String z : new String[]{"导航模式", "路线偏好", "智能推荐", "躲避拥堵", "不走高速", "高速优先", "少收费", "速度最快", "大路优先", "避开限行", "开启后避开限行道路", "导航播报", "详细播报", "简洁播报",
                "点击登录华为账号", "我的爱车", "设置车牌、避开限行", "添加", "绑定", "绑定微信账号", "绑定高德账号", "搜索目的地", "家", "公司", "点击设置", "设置", "路况", "更多", "北"})
            ok(real.find(z) != null && TextRules.hasArabic(real.find(z)), "car page: " + z);
        eq(real.find("设 置 ："), "الإعدادات:", "spaces and a wide colon");
        eq(real.find("限速１２０"), "حدّ السرعة 120", "wide digits");
        eq(real.find("剩余12公里"), "المتبقّي 12 كم", "a value without a space");
        eq(real.find("蓝牙：已关闭"), "بلوتوث: إيقاف", "parts with Chinese punctuation");
        eq(real.find("回家，避开拥堵。"), "إلى المنزل، تجنّب الازدحام.", "two phrases");
        eq(real.find("蓝牙，香蕉"), null, "half a Chinese translation is refused");
        eq(real.find("已连接到香蕉和苹果还有很多水果"), null, "a long unknown phrase is not a device name");
    }

    /** صفحة تنزلق إلى مكانها: لا تُرسم وهي تتحرّك، ولا تُحبس إلى الأبد. */
    static void opening() {
        Opening o = new Opening();
        List<Label> none = new ArrayList<>();
        ok(o.ready(Arrays.asList(at("A", "أ", 0, 40), at("B", "ب", 0, 140)), none, true, 0).isEmpty() && o.held == 2, "a page that just appeared waits");
        ok(o.ready(Arrays.asList(at("A", "أ", 0, 20), at("B", "ب", 0, 120)), none, false, 100).isEmpty(), "still sliding");
        ok(o.ready(Arrays.asList(at("A", "أ", 0, 0), at("B", "ب", 0, 100)), none, false, 200).isEmpty(), "just arrived");
        List<Label> there = o.ready(Arrays.asList(at("A", "أ", 0, 0), at("B", "ب", 0, 100)), none, false, 300);
        ok(there.size() == 2 && o.held == 0, "at rest: drawn");
        ok(o.ready(Arrays.asList(at("A", "أ", 0, 0), at("B", "ب", 0, 100), at("C", "ج", 0, 200)), there, false, 400).size() == 3, "a new line on a page already shown does not wait");
        o = new Opening();
        int y = 0; long t = 0;
        while (o.ready(Arrays.asList(at("A", "أ", 0, y += 9)), none, t == 0, t).isEmpty()) ok((t += 100) < 1000, "a page that never stops is drawn anyway");
    }

    static void flicker() {
        LabelStore s = new LabelStore();
        Label A = at("A", "أ", 0, 0), B = at("B", "ب", 0, 100), C = at("C", "ج", 0, 200);
        ok(s.update(Arrays.asList(A, B, C), boxes(A, B, C), 0), "first draw");
        // القراءة نفسها، وبإزاحة بكسل: لا رسم.
        ok(!s.update(Arrays.asList(at("A", "أ", 1, 0), at("B", "ب", 0, 101), at("C", "ج", 0, 200)), boxes(A, B, C), 100), "jitter does not redraw");
        // قراءة ناقصة ثمّ كاملة: لا رسم ولا وميض.
        ok(!s.update(Arrays.asList(at("A", "أ", 0, 0), at("C", "ج", 0, 200)), boxes(A, C), 200), "one missing read is held");
        ok(s.holding, "asks for a confirming read");
        eq(s.shown().size(), 3, "B still shown");
        ok(!s.update(Arrays.asList(at("A", "أ", 0, 0), at("B", "ب", 0, 100), at("C", "ج", 0, 200)), boxes(A, B, C), 300), "back without redraw");
        eq(s.flickers, 0, "no flicker");
        // غاب حقًّا: يزول بعد المهلة.
        s.update(Arrays.asList(at("A", "أ", 0, 0), at("C", "ج", 0, 200)), boxes(A, C), 400);
        ok(s.update(Arrays.asList(at("A", "أ", 0, 0), at("C", "ج", 0, 200)), boxes(A, C), 640), "really gone");
        eq(s.shown().size(), 2, "B removed");
        // نصّ آخر حلّ في مكان C: يزول حالًا ولا يتراكبان.
        Label D = at("D", "د", 0, 200);
        ok(s.update(Arrays.asList(at("A", "أ", 0, 0), D), boxes(A, D), 700), "replaced");
        eq(s.shown().size(), 2, "no overlap");
        Box arabic = new Box(0, 0, 100, 30);
        s.update(Arrays.asList(at("D", "د", 0, 200)), Arrays.asList(arabic, D.ink), 750);
        eq(s.shown().size(), 1, "arabic text took the place of A");
        // صفحة جديدة: القديم كلّه يزول في القراءة نفسها.
        Label X = at("X", "س", 300, 300);
        s.update(Arrays.asList(X), boxes(X), 800);
        eq(s.shown().size(), 1, "new page drops old labels at once");
        ok(!s.unreadable(900), "short gap is held");
        ok(s.unreadable(1300), "long gap clears");
        eq(s.shown().size(), 0, "nothing stuck");
        // صفحة بلا إنجليزيّ.
        s.update(Arrays.asList(X), boxes(X), 1400);
        ok(s.update(new ArrayList<>(), new ArrayList<>(), 1450), "page without English clears at once");
        // التمرير: السطر نفسه يتحرّك ولا يُعدّ وميضًا.
        LabelStore m = new LabelStore();
        for (int i = 0; i < 10; i++) { Label q = at("A", "أ", 0, 400 - i * 30), w = at("A", "أ", 0, 800 - i * 30); m.update(Arrays.asList(q, w), boxes(q, w), i * 50); }
        eq(m.shown().size(), 2, "duplicates matched by nearest");
        eq(m.flickers, 0, "scroll is not flicker");
    }

    static void colors() {
        int[] px = new int[1000];
        Arrays.fill(px, 0xFF202430);
        for (int i = 0; i < 120; i++) px[i * 7] = 0xFFF0F0F0;
        for (int i = 0; i < 100; i++) px[i * 7 + 1] = 0xFF888888;
        int[] c = ColorSampler.sample(px);
        eq(c[0], 0xFF202430, "background");
        eq(c[1], 0xFFF0F0F0, "text, not its antialiased edge");
        Arrays.fill(px, 0xFF101010);
        eq(ColorSampler.sample(px), null, "flat area is not text");
        Arrays.fill(px, 0, 700, 0xFFC2C5DF);
        eq(ColorSampler.surface(px), 0xFFC2C5DF, "what surrounds the label");
        for (int i = 0; i < px.length; i++) px[i] = 0xFF000000 | i * 9 % 256 << 16 | i * 31 % 256 << 8 | i * 57 % 256;
        eq(ColorSampler.surface(px), 0, "a picture has no single colour");
        eq(ColorSampler.readable(0xFFF2F3F5, 0xFFF0F0F0), 0xFF101216, "white on white is replaced");
        int dim = ColorSampler.readable(0xFFB9BEC6, 0xFFE6ECF0);
        ok((dim & 255) < 0x80 && (dim & 255) > 0x30, "a pale grey on a white button is strengthened, not turned black: " + Integer.toHexString(dim));
        eq(ColorSampler.readable(dim, 0xFFE6ECF0), dim, "once is enough");
        eq(ColorSampler.readable(0xFFFFFFFF, 0xFF00A8F0), 0xFFFFFFFF, "white on a blue card stays white");
        eq(ColorSampler.readable(0xFF4FD1C5, 0xFF1C2430), 0xFF4FD1C5, "a readable colour is kept");
    }

    static void placement() {
        Box parent = new Box(0, 0, 600, 60), ink = new Box(20, 10, 200, 50);
        eq(Placement.anchor(ink, ink, parent, false), Label.LEFT, "left");
        eq(Placement.anchor(new Box(400, 10, 580, 50), new Box(400, 10, 580, 50), parent, false), Label.RIGHT, "right");
        eq(Placement.anchor(new Box(210, 10, 390, 50), parent, parent, false), Label.CENTER, "center");
        eq(Placement.anchor(ink, ink, new Box(18, 0, 202, 60), false), Label.LEFT, "a box that hugs its text says nothing about centring");
        eq(Placement.anchor(ink, ink, new Box(18, 0, 202, 60), true), Label.RIGHT, "same, right-to-left screen");
        Box sw = new Box(500, 0, 590, 60);
        eq(Placement.room(ink, ink, parent, Label.LEFT, Arrays.asList(ink, sw)), new Box(20, 10, 492, 50), "stops before the switch");
        Box c = Placement.room(new Box(210, 10, 390, 50), new Box(210, 10, 390, 50), parent, Label.CENTER, Arrays.asList(sw));
        eq(c.l + c.r, 600, "stays centred");
        ok(c.r <= 492, "centre respects neighbour");
        // «不走高速» و«高速优先»: زرّان ضيّقان، وكلّ عربيّة أطول من مكانها.
        Label a = new Label(1, "a", "أ", new Box(366, 216, 474, 256), new Box(314, 204, 526, 268), Label.CENTER, 1, 20, 0, -1);
        Label b = new Label(1, "b", "ب", new Box(534, 216, 642, 256), new Box(482, 204, 694, 268), Label.CENTER, 1, 20, 0, -1);
        ok(Placement.share(b, a), "two wide neighbours share the gap");
        eq(a.room, new Box(340, 204, 500, 268), "left one keeps its half and stays centred");
        eq(b.room, new Box(508, 204, 668, 268), "right one too");
        ok(!Placement.share(a, b), "settled after one pass");
        ok(!Placement.share(a, new Label(1, "c", "ج", new Box(366, 300, 474, 340), new Box(0, 300, 600, 340), Label.CENTER, 1, 20, 0, -1)), "another row is no neighbour");
    }

    /** صورة عرضها w وارتفاعها h من دالّة لون، والمستطيل المرسوم وسطها. */
    static Ground ground(int w, int h, java.util.function.IntBinaryOperator c) {
        int m = Ground.MARGIN, W = w + 2 * m, H = h + 2 * m;
        int[] px = new int[W * H];
        for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) px[y * W + x] = 0xFF000000 | c.applyAsInt(x, y);
        for (int y = m; y < m + h; y++) for (int x = m; x < m + w; x++) px[y * W + x] = 0xFFFF00FF;   // ما رسمناه نحن لا يدخل الحساب
        return Ground.of(Ground.edges(px, W, H, new Box(m, m, m + w, m + h)), 0xFFFFFFFF, 0xFF202430, w, h);
    }

    static void ground() {
        Ground f = ground(200, 40, (x, y) -> 0x202430);
        ok(f.patch == null && f.background == 0xFF202430, "one surface, one colour");
        // خطّ تحت التبويب المختار
        f = ground(200, 40, (x, y) -> y > 48 && x > 70 && x < 130 ? 0xFFFFFF : 0x202430);
        ok(f.patch == null && f.background == 0xFF202430, "an underline is not the background");
        // سماء متدرّجة من أعلى إلى أسفل: أوّل صفّ بلون ما فوقه وآخر صفّ بلون ما تحته
        f = ground(200, 40, (x, y) -> (40 + y * 3) << 16 | 0x2030);
        ok(f.patch != null, "a gradient is not one box");
        int top = f.patch[3] >> 16 & 255, bottom = f.patch[3 * Ground.COLS + 3] >> 16 & 255;
        ok(top < 75 && bottom > 160 && top < (f.patch[Ground.COLS + 3] >> 16 & 255), "follows the gradient: " + top + " " + bottom);
        ok(f.like(ground(200, 40, (x, y) -> (41 + y * 3) << 16 | 0x2030)), "one step brighter is the same");
        ok(!f.like(ground(200, 40, (x, y) -> 0x202430)), "a banner over it is not");
        ok(!f.wide, "white on a dim sky needs no box of its own");
        ok(ground(200, 40, (x, y) -> x < 6 || x >= 206 ? 0xE0E0E0 : 0x202430).wide, "white Arabic wider than its dark pill over a bright picture keeps a box under it");
        ok(ground(200, 40, (x, y) -> x < 30 && y > 30 ? 0xF0F0F0 : 0x202430).wide, "one end lost in white is enough, however clear the other");
        f = ground(200, 40, (x, y) -> y < 6 ? 0xFFFFFF : 0x202430);
        ok(f.patch == null && f.background == 0xFF202430, "an icon right above the line is not a gradient");
        f = ground(200, 40, (x, y) -> x < 6 || x >= 206 ? 0x101010 : 0x283040);
        ok(f.patch == null && f.background == 0xFF283040, "Arabic wider than its button stays the button's colour");
        // عنوان وتحته وصفه، وكلاهما رُسم بلون الصفحة السابقة: القياس من الصفحة لا من صندوق الجار
        int W = 212, H = 52;
        int[] px = new int[W * H];
        Arrays.fill(px, 0xFFDBD9DD);
        for (int y = 46; y < H; y++) for (int x = 0; x < W; x++) px[y * W + x] = 0xFFF2F0F4;
        Box hole = new Box(6, 6, 206, 46);
        eq(Ground.of(Ground.edges(px, W, H, hole), 0xFF101010, 0xFFF2F0F4, 200, 40).background, 0xFFF2F0F4, "our own box next to it misleads");
        Ground.blank(px, W, H, new Box(6, 46, 300, 80));
        eq(Ground.of(Ground.edges(px, W, H, hole), 0xFF101010, 0xFFF2F0F4, 200, 40).background, 0xFFDBD9DD, "so it is left out");
        int[] a = new int[Ground.EDGES], b = new int[Ground.EDGES];
        Arrays.fill(a, 0xFF202430); Arrays.fill(b, 0xFF202430);
        for (int i = 0; i < 8; i++) b[i] = 0xFFFFFFFF;
        eq(Ground.apart(a, b), 0, "one side blinking is not a change");
        Arrays.fill(b, 0xFF909090);
        ok(Ground.apart(a, b) > 100, "another page is");
    }

    /** سؤال لا يُجاب: يُترك خيطه ولا يلمس شيئًا حين يستيقظ. */
    static void asker() throws Exception {
        Asker a = new Asker("t", 60, 400);
        eq(a.run(() -> Asker.ask(() -> 7)), 7, "an answer passes through");
        List<String> touched = java.util.Collections.synchronizedList(new ArrayList<>());
        java.util.function.Supplier<String> slow = () -> { try { Thread.sleep(300); } catch (InterruptedException e) { touched.add("cut"); } return "x"; };
        long t = System.nanoTime();
        boolean late = false;
        try { a.run(() -> { try { Asker.ask(slow); } catch (RuntimeException e) { touched.add("caught"); } touched.add("went on"); return 0; }); }
        catch (Asker.Late e) { late = true; }
        ok(late && (System.nanoTime() - t) / 1_000_000 < 250, "does not wait for an answer that is not coming");
        eq(a.run(() -> 8), 8, "the next question goes out at once");
        Thread.sleep(400);
        eq(touched.size(), 0, "the one left behind touches nothing");
        boolean failed = false;
        try { a.run(() -> { throw new IllegalStateException("gone"); }); } catch (IllegalStateException e) { failed = "gone".equals(e.getMessage()); }
        ok(failed, "an error in the work is the caller's");
        int[] n = {0};
        a.run(() -> { for (int i = 0; i < 12; i++) { Asker.ask(() -> { try { Thread.sleep(15); } catch (InterruptedException e) { n[0] = -99; } return 0; }); n[0]++; } return 0; });
        eq(n[0], 12, "many quick answers are not one slow one");
        a.stop();
    }

    /** ترجمات صفحة ألوانها متفرّقة، ثمّ ظهرت فوقها نافذة. */
    static void veil() {
        List<int[]> page = new ArrayList<>(), dim = new ArrayList<>(), photo = new ArrayList<>(), gray = new ArrayList<>(), flat = new ArrayList<>(), flatDim = new ArrayList<>();
        int[] colors = {0xFFB4B4C0, 0xFF1EA0F0, 0xFFB4B4C0, 0xFF303846, 0xFFE0E4EA};
        java.util.Random r = new java.util.Random(7);
        for (int c : colors) {
            int[] a = new int[Ground.EDGES], b = a.clone(), p = a.clone(), g = a.clone(), f = a.clone(), d = a.clone();
            for (int i = 0; i < a.length; i++) {
                int k = r.nextInt(5);
                a[i] = c - k * 0x10101;
                b[i] = 0xFF000000 | (a[i] >> 17 & 127) << 16 | (a[i] >> 9 & 127) << 8 | a[i] >> 1 & 127;
                int v = 40 + r.nextInt(200);
                p[i] = 0xFF000000 | v << 16 | v << 8 | v;
                g[i] = 0xFF7A7F84; f[i] = 0xFF14181F; d[i] = 0xFF2A2E35;
            }
            page.add(a); dim.add(b); photo.add(p); gray.add(g); flat.add(f); flatDim.add(d);
        }
        ok(!Veil.hides(page, page), "a clear window hides nothing");
        ok(!Veil.hides(page, dim), "a page dimmed behind a dialog is still there");
        ok(Veil.hides(page, photo), "a camera over it");
        ok(Veil.hides(page, gray), "a camera that has not lit up yet");
        ok(Veil.hides(flat, photo), "a picture over a plain page");
        ok(!Veil.hides(flat, flatDim), "a plain page dimmed");
        List<int[]> guess = new ArrayList<>();
        for (int i = 0; i < page.size(); i++) guess.add(Ground.flat(0x12161D));
        ok(Veil.hides(guess, photo), "a camera over lines no picture had seen yet");
        ok(!Veil.hides(guess, guess), "the same page is not hidden");
        List<int[]> one = new ArrayList<>(page);
        one.set(0, photo.get(0));
        ok(!Veil.hides(page, one), "one line changed: the page is there");
    }

    static void sightings() {
        List<Sightings.Line> w = Arrays.asList(new Sightings.Line("Reference", new Box(0, 0, 90, 20)), new Sightings.Line("height", new Box(97, 0, 150, 20)), new Sightings.Line("Eco", new Box(300, 0, 330, 20)));
        List<Sightings.Line> l = Sightings.join(w);
        eq(l.size(), 2, "a wide gap separates two texts");
        List<Sightings.Line> bar = Sightings.join(Arrays.asList(new Sightings.Line("20", new Box(0, 0, 30, 20)), new Sightings.Line(">", new Box(50, 0, 60, 20)), new Sightings.Line("FAN", new Box(78, 0, 120, 20))));
        eq(bar.get(bar.size() - 1).text, "FAN", "an arrow beside a word is not part of it");
        eq(l.get(0).text, "Reference height", "near words are one line");
        java.util.Map<String, String> known = new java.util.HashMap<>();
        known.put("Discharge capacity: 5 h, discharge limits 10%", "مدّة");
        known.put("Every Day", "كلّ يوم");
        l = Sightings.known(Arrays.asList(new Sightings.Line("Discharge capacity: 5 h, discharge", new Box(0, 0, 300, 20)), new Sightings.Line("limits 10%", new Box(3, 25, 90, 45)),
                new Sightings.Line("Every Day", new Box(0, 90, 90, 110)), new Sightings.Line("Sunset Boulevard", new Box(0, 200, 90, 220))), known::get);
        eq(l.size(), 2, "a street name is left alone");
        eq(l.get(0).lines, 2, "a sentence over two lines is one");
        eq(l.get(0).box, new Box(0, 0, 300, 45), "and covers both");
        eq(Sightings.alpha(0xFF000000, 0xFFFFFFFF), 252, "trace of the original, invisible");
        int[] a = new int[5000], b = new int[5000];
        Arrays.fill(a, 0xFF202430); Arrays.fill(b, 0xFF202430);
        b[7] = 0xFF232730;
        ok(!Sightings.changed(a, b), "one pixel is noise");
        for (int i = 0; i < 300; i++) b[i * 9] = 0xFF242834;
        ok(Sightings.changed(a, b), "the text below changed");
        java.util.Set<String> p = new java.util.HashSet<>(Arrays.asList("a", "b", "c", "d"));
        ok(Sightings.samePage(true, p, new java.util.HashSet<>(Arrays.asList("a", "b", "x"))), "half stayed");
        ok(!Sightings.samePage(true, p, new java.util.HashSet<>(Arrays.asList("a", "x", "y"))), "another page in the same window");
        ok(!Sightings.samePage(false, p, p), "another window");
        eq(TextRules.keepNames("ADS usage report", "تقرير استخدام الإعلانات"), "تقرير استخدام ADS", "ADS is the driving system");
        eq(TextRules.keepNames("ADS Service Packages", "حزم ADSSERVICE"), "حزم ADS", "two words glued by the machine");
        eq(TextRules.keepNames("ADS quiz", "اختبار"), null, "a lost name is refused");
        eq(TextRules.keepNames("Loads of ads", "كثير"), null, "token only");
        eq(TextRules.keepNames("Heads up", "انتبه"), "انتبه", "not inside a word");
    }

    /** صفّان معروفان وصفّ دخل أثناء الحركة، وقراءتها كلّها أخطأت بأربعين بكسلًا. */
    static void rows() {
        Flow f = new Flow(1, new Box(0, 0, 1000, 800));
        f.sample(0, 0, 0);
        Label A = at("A", 100), B = at("B", 200);
        A.flow = B.flow = f;
        Label a = at("A", 340), b = at("B", 440), c = at("C", 40);
        for (Label l : new Label[]{a, b, c}) { l.flow = f; l.baseY = l.spotY = 200; }
        List<Label> fresh = new ArrayList<>(Arrays.asList(c, a, b));
        ok(LabelStore.steady(fresh, Arrays.asList(A, B), f), "two known rows agree: the new one can be trusted");
        eq(c.now(new float[]{0, 200}).ink.t, 0, "a row read in motion is moved to where its neighbours say");
        Label a3 = at("A", 340), c3 = at("C", 40), b3 = at("B", 500);
        for (Label l : new Label[]{a3, b3, c3}) { l.flow = f; l.baseY = l.spotY = 200; }
        ok(!LabelStore.steady(new ArrayList<>(Arrays.asList(c3)), Arrays.asList(A, B), f), "nothing known among the rows read: no proof of where they are");
        ok(!LabelStore.steady(new ArrayList<>(Arrays.asList(c3, a3, b3)), Arrays.asList(A, B), f), "known rows that disagree: read at different moments");
        LabelStore s = new LabelStore();
        s.replace(new ArrayList<>(Arrays.asList(A, B, c)));
        Label a2 = at("A", 300), c2 = at("C", 0), still = at("Title", 700);
        a2.flow = c2.flow = f;
        s.replace(new ArrayList<>(Arrays.asList(at("A", 260), B, still)));
        for (Label l : s.shown()) if (l != still) l.flow = f;
        ok(s.settle(Arrays.asList(a2, c2), f, boxes(a2, c2), 10), "the list stopped");
        eq(s.slip, 40, "how far a line was from its text");
        eq(LabelStore.gap(false, false, 100), 300L, "a quarter of the time");
        eq(LabelStore.gap(false, false, 5000), 900L, "one slow read does not blind us for fifteen seconds");
        eq(LabelStore.gap(true, false, 5000), 400L, "nor while the list moves");
        LabelStore off = new LabelStore();
        Label o1 = at("Off", 100), o2 = at("Off", 292), o3 = at("Off", 292);
        o1.flow = o2.flow = o3.flow = f;
        off.replace(new ArrayList<>(Arrays.asList(o1)));
        off.settle(Arrays.asList(o3), f, boxes(o3), 10);
        eq(off.slip, 192, "one of each is a real distance");
        off.replace(new ArrayList<>(Arrays.asList(o1)));
        off.settle(Arrays.asList(o2, at("Off", 484)), f, boxes(o2), 20);
        eq(off.slip, 0, "a repeated value is not measured against its twin");
        eq(s.shown().size(), 4, "what is not read yet stays, so does what is outside the list");
        ok(s.shown().contains(a2) && s.shown().contains(c2) && s.shown().contains(still), "the fresh places win");
    }
}
