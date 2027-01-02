package com.omran.screenar.core;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Function;

/** ما تقوله القراءة البصريّة يُرتَّب هنا: أيّ الكلمات سطر واحد، وأيّ الأسطر جملة، وأيّها نعرفه. */
public final class Sightings {
    private Sightings() {}

    /** أثر النصّ الأصليّ تحت ترجمته: ثلاث درجات من 255 لا تراها العين، وتكفي لنعرف أنّه تبدّل. */
    private static final int TRACE = 3, SEEN = 2;

    public static final class Line {
        public final String text;
        public final Box box;
        public String arabic;
        public int lines = 1;
        public Line(String text, Box box) { this.text = text; this.box = box; }
    }

    /** كلمات سطر واحد؛ فراغ أوسع من حرفين يفصل نصّين متجاورين. */
    public static List<Line> join(List<Line> words) {
        List<Line> out = new ArrayList<>();
        for (Line w : words) {
            // سهم أو فاصل بجانب الكلمة («‹ 20 › FAN») ليس منها.
            if (w.box.empty() || w.text.matches("[^\\p{L}\\p{N}&+\\-]+")) continue;
            Line last = out.isEmpty() ? null : out.get(out.size() - 1);
            if (last != null && w.box.l - last.box.r < Math.max(last.box.h(), w.box.h()) * 12 / 10)
                out.set(out.size() - 1, new Line(last.text + " " + w.text, union(last.box, w.box)));
            else out.add(w);
        }
        return out;
    }

    /** أطول جملة معروفة أوّلًا: ثلاثة أسطر متتالية، ثمّ سطران، ثمّ سطر. */
    public static List<Line> known(List<Line> lines, Function<String, String> book) {
        List<Line> out = new ArrayList<>();
        Set<Line> used = new HashSet<>();
        for (Line first : lines) {
            if (used.contains(first)) continue;
            List<Line> run = new ArrayList<>();
            for (Line l = first; l != null && run.size() < 3; l = below(l, lines)) if (used.contains(l)) break; else run.add(l);
            for (int n = run.size(); n > 0; n--) {
                Line all = first;
                for (int k = 1; k < n; k++) all = new Line(all.text + " " + run.get(k).text, union(all.box, run.get(k).box));
                String ar = book.apply(all.text);
                if (ar == null || !TextRules.hasArabic(ar)) continue;
                all.arabic = ar;
                all.lines = n;
                out.add(all);
                used.addAll(run.subList(0, n));
                break;
            }
        }
        return out;
    }

    /** السطر الذي تحته مباشرة وبمقاسه ومن البداية نفسها. القارئ يفرّق جملة واحدة على كتلتين أحيانًا، فلا يُعتمد على كتله. */
    private static Line below(Line a, List<Line> lines) {
        int h = a.box.h();
        for (Line b : lines) {
            int gap = b.box.t - a.box.b;
            if (gap > -h / 3 && gap < h && b.box.t > a.box.t + h / 2 && Math.abs(b.box.l - a.box.l) < h && Math.abs(b.box.h() - h) < h / 2) return b;
        }
        return null;
    }

    /** مقاس الخطّ من ارتفاع الحروف كما رُسمت: سطر بلا «g» و«y» أقصر من سطر فيه منها. */
    public static float size(Line l) {
        boolean deep = l.text.matches(".*[gjpqy,].*");
        return l.lines > 1 ? l.box.h() / (l.lines - 1 + 0.9f) / 1.17f : l.box.h() * (deep ? 1.02f : 1.25f);
    }

    /** شفافيّة خلفيّة الترجمة حتّى يبقى من الأصل أثر لا يُرى، مهما كان تباينه. */
    public static int alpha(int background, int color) {
        int most = 60;
        for (int s = 0; s < 24; s += 8) most = Math.max(most, Math.abs((background >> s & 255) - (color >> s & 255)));
        return 255 - Math.round(255f * TRACE / most);
    }

    /** تبدّل ما تحت الترجمة؟ صورتان للمستطيل نفسه، والفرق درجتان فأكثر في أكثر من خُمسي واحد من المئة من بكسلاته. */
    public static boolean changed(int[] before, int[] now) {
        if (before.length != now.length) return true;
        int n = 0;
        for (int i = 0; i < now.length; i++) for (int s = 0; s < 24; s += 8) if (Math.abs((before[i] >> s & 255) - (now[i] >> s & 255)) >= SEEN) { n++; break; }
        return n * 250 > now.length;
    }

    /** الصفحة نفسها ما دام نصف نصوصها باقيًا والنافذة هي هي. */
    public static boolean samePage(boolean sameWindow, Set<String> before, Set<String> now) {
        if (!sameWindow) return false;
        int both = 0;
        for (String k : now) if (before.contains(k)) both++;
        return both > 0 ? both * 2 >= before.size() : before.isEmpty() && now.isEmpty();
    }

    private static Box union(Box a, Box b) { return new Box(Math.min(a.l, b.l), Math.min(a.t, b.t), Math.max(a.r, b.r), Math.max(a.b, b.b)); }
}
