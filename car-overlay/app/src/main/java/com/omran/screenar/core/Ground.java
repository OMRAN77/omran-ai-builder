package com.omran.screenar.core;

import java.util.Arrays;

/**
 * ما وراء السطر: لون واحد إن كان سطحًا واحدًا، وإلّا رقعة صغيرة تُكمل التدرّج من ألوان ما حول المستطيل
 * (سماء، زجاج، صورة)، فلا يظهر صندوق بلون واحد فوقها.
 */
public final class Ground {
    public static final int COLS = 10, ROWS = 4, EDGES = 2 * (COLS + ROWS);
    /** الإطار المقروء حول المستطيل: يبدأ بعد بكسلين (حافّة منعّمة) وعرضه أربعة. */
    public static final int MARGIN = 6;
    private static final int GAP = 2, SAME = 12, JUMP = 80, STRAY = 60, CORNER = 40;

    /** لون واحد (المتوسّط إن كان تدرّجًا)، ولون الحروف عليه، والرقعة أو null. */
    public final int background, color;
    public final int[] patch;

    /** العربيّة أطول من أصلها وطرفها يقع على ما لا تُقرأ فوقه (صورة ساطعة، خارج زرّ داكن): الصندوق يمتدّ تحتها كلّها. */
    public final boolean wide;

    public Ground(int background, int color, int[] patch) { this(background, color, patch, false); }
    public Ground(int background, int color, int[] patch, boolean wide) { this.background = background; this.color = color; this.patch = patch; this.wide = wide; }

    /** إطار سطح بلون واحد. */
    public static int[] flat(int color) { int[] e = new int[EDGES]; Arrays.fill(e, color | 0xFF000000); return e; }

    /**
     * @param px مستطيل مقروء مع هامشه، عرضه w وارتفاعه h، والمرسوم فيه hole.
     * @return ألوان الإطار: فوق ثمّ تحت (COLS لكلّ منهما)، ثمّ يسار ثمّ يمين (ROWS)؛ صفر لما وقع خارج الشاشة.
     */
    public static int[] edges(int[] px, int w, int h, Box hole) {
        int[] e = new int[EDGES];
        int depth = MARGIN - GAP;
        for (int i = 0; i < COLS; i++) {
            int l = hole.l + hole.w() * i / COLS, r = Math.max(l + 1, hole.l + hole.w() * (i + 1) / COLS);
            e[i] = median(px, w, h, l, hole.t - GAP - depth, r, hole.t - GAP);
            e[COLS + i] = median(px, w, h, l, hole.b + GAP, r, hole.b + GAP + depth);
        }
        for (int i = 0; i < ROWS; i++) {
            int t = hole.t + hole.h() * i / ROWS, b = Math.max(t + 1, hole.t + hole.h() * (i + 1) / ROWS);
            e[2 * COLS + i] = median(px, w, h, hole.l - GAP - depth, t, hole.l - GAP, b);
            e[2 * COLS + ROWS + i] = median(px, w, h, hole.r + GAP, t, hole.r + GAP + depth, b);
        }
        return e;
    }

    /** ما رسمناه نحن بجانب السطر ليس خلفيّة: سطران متجاوران يقيس كلّ منهما صندوق الآخر فيثبّتان لونًا قديمًا إلى الأبد. */
    public static void blank(int[] px, int w, int h, Box ours) {
        Box b = new Box(ours.l - 1, ours.t - 1, ours.r + 1, ours.b + 1).clip(new Box(0, 0, w, h));
        for (int y = b.t; y < b.b; y++) for (int x = b.l; x < b.r; x++) px[y * w + x] = 0;
    }

    /** @param color لون الحروف المرغوب. @param base خلفيّة الحروف كما عُرفت قبلًا. @return null إن لم يُقرأ شيء. */
    public static Ground of(int[] edges, int color, int base, int w, int h) {
        int flat = flat(edges);
        if (flat == 0 && !smooth(edges)) flat = nearest(edges, base);
        if (flat != 0) return new Ground(flat, ColorSampler.readable(color, flat), null, lost(edges, ColorSampler.readable(color, flat)));
        int[] p = patch(edges, w, h);
        if (p == null) return null;
        int mean = mean(p);
        return new Ground(mean, ColorSampler.readable(color, mean), p, lost(edges, ColorSampler.readable(color, mean)));
    }

    /** أحد طرفي السطر: ربع ما حوله أو أكثر لا تظهر عليه الحروف؟ كلّ طرف وحده، فلا يستر سليمٌ ضائعًا. */
    private static boolean lost(int[] e, int color) {
        for (int side = 0; side < 2; side++) {
            int n = 0, bad = 0;
            for (int i = 0; i < ROWS + 4; i++) {
                int near = i < 6 ? i - 4 : i - 6;   // عمودان من الحافّة العليا ثمّ السفليّة عند هذا الطرف
                int c = e[i < ROWS ? 2 * COLS + side * ROWS + i : (i < 6 ? 0 : COLS) + (side == 0 ? near : COLS - 1 - near)];
                if (c == 0) continue;
                n++;
                if (ColorSampler.contrast(color, c) < 2.3f) bad++;
            }
            if (bad > 1 && bad * 4 >= n) return true;
        }
        return false;
    }

    /** أقرب إلى ما نراه الآن من أن يُعاد رسمه؟ */
    public boolean like(Ground o) {
        if (color != o.color || wide != o.wide || (patch == null) != (o.patch == null)) return false;
        if (patch == null) return !ColorSampler.differ(background, o.background);
        int far = 0;
        for (int i = 0; i < patch.length; i++) far += distance(patch[i], o.patch[i]);
        return far <= 12 * patch.length;
    }

    /** لون ثلاثة أرباع الإطار، أو صفر. خطّ تحت التبويب أو زرّ يلامس طرفه لا يغيّران الحكم. */
    static int flat(int[] e) {
        int[] seen = known(e);
        if (seen.length == 0) return 0;
        int mid = middle(seen, seen.length), same = 0;
        long r = 0, g = 0, b = 0;
        for (int c : seen) if (distance(c, mid) <= SAME) { same++; r += c >> 16 & 255; g += c >> 8 & 255; b += c & 255; }
        return same * 4 >= seen.length * 3 ? rgb(r / same, g / same, b / same) : 0;
    }

    /**
     * التدرّج متّصل عند الأركان: آخر الحافّة العليا بلون أوّل الحافّة اليمنى. أمّا أيقونة فوق السطر، أو ترجمة أعرض من زرّها،
     * فحافّة منها تخالف جارتيها: سطحان متجاوران، لا رقعة تخلط بينهما.
     */
    static boolean smooth(int[] edges) {
        int[] e = edges.clone();
        for (int[] side : new int[][]{{0, COLS}, {COLS, COLS}, {2 * COLS, ROWS}, {2 * COLS + ROWS, ROWS}}) clean(e, side[0], side[1], 0);
        int left = 2 * COLS, right = left + ROWS;
        int[][] corners = {{0, left}, {COLS - 1, right}, {COLS, left + ROWS - 1}, {2 * COLS - 1, right + ROWS - 1}};
        for (int[] c : corners) if (e[c[0]] != 0 && e[c[1]] != 0 && distance(e[c[0]], e[c[1]]) > CORNER) return false;
        return true;
    }

    /** السطح الذي تحت الحروف من بين ما حولها. */
    private static int nearest(int[] edges, int base) {
        int best = 0;
        for (int c : edges) if (c != 0 && (best == 0 || distance(c, base) < distance(best, base))) best = c;
        return best;
    }

    /** كلّ خانة من أقرب الإطار إليها: القريب أثقل. */
    static int[] patch(int[] edges, int w, int h) {
        int[] e = edges.clone();
        int[] seen = known(e);
        if (seen.length == 0) return null;
        int all = middle(seen, seen.length);
        clean(e, 0, COLS, all);
        clean(e, COLS, COLS, all);
        clean(e, 2 * COLS, ROWS, all);
        clean(e, 2 * COLS + ROWS, ROWS, all);
        int[] out = new int[COLS * ROWS];
        float cw = w / (float) COLS, ch = h / (float) ROWS;
        for (int y = 0; y < ROWS; y++) for (int x = 0; x < COLS; x++) {
            float[] near = {1 / ((y + 0.5f) * ch), 1 / ((ROWS - y - 0.5f) * ch), 1 / ((x + 0.5f) * cw), 1 / ((COLS - x - 0.5f) * cw)};
            int[] from = {e[x], e[COLS + x], e[2 * COLS + y], e[2 * COLS + ROWS + y]};
            float r = 0, g = 0, b = 0, sum = 0;
            for (int i = 0; i < 4; i++) { sum += near[i]; r += near[i] * (from[i] >> 16 & 255); g += near[i] * (from[i] >> 8 & 255); b += near[i] * (from[i] & 255); }
            out[y * COLS + x] = rgb((long) (r / sum + 0.5f), (long) (g / sum + 0.5f), (long) (b / sum + 0.5f));
        }
        return out;
    }

    /** بُعد إطارين قُرئا في وقتين: الوسيط، فزرّ يومض في طرف منه لا يُعدّ تغيّرًا. */
    public static int apart(int[] a, int[] b) {
        int[] d = new int[a.length];
        int n = 0;
        for (int i = 0; i < a.length; i++) if (a[i] != 0 && b[i] != 0) d[n++] = distance(a[i], b[i]);
        if (n == 0) return 0;
        Arrays.sort(d, 0, n);
        return d[n / 2];
    }

    /** التدرّج يمشي خطوة خطوة؛ أمّا القفزة فشيء مجاور (خطّ، أيقونة) يُستبدل بوسط حافّته. */
    private static void clean(int[] e, int from, int n, int all) {
        int[] seen = new int[n];
        int k = 0;
        for (int i = from; i < from + n; i++) if (e[i] != 0) seen[k++] = e[i];
        int mid = k == 0 ? all : middle(seen, k);
        boolean jump = false;
        for (int i = from; i < from + n; i++) {
            if (e[i] == 0) e[i] = mid;
            if (i > from && distance(e[i], e[i - 1]) > JUMP) jump = true;
        }
        if (jump) for (int i = from; i < from + n; i++) if (distance(e[i], mid) > STRAY) e[i] = mid;
    }

    private static int[] known(int[] e) { return Arrays.stream(e).filter(c -> c != 0).toArray(); }

    private static int mean(int[] p) {
        long r = 0, g = 0, b = 0;
        for (int c : p) { r += c >> 16 & 255; g += c >> 8 & 255; b += c & 255; }
        return rgb(r / p.length, g / p.length, b / p.length);
    }

    private static int median(int[] px, int w, int h, int l, int t, int r, int b) {
        l = Math.max(0, l); t = Math.max(0, t); r = Math.min(w, r); b = Math.min(h, b);
        if (r <= l || b <= t) return 0;
        int[] c = new int[(r - l) * (b - t)];
        int n = 0;
        for (int y = t; y < b; y++) for (int x = l; x < r; x++) if (px[y * w + x] != 0) c[n++] = px[y * w + x];
        return n == 0 ? 0 : middle(c, n);
    }

    private static int middle(int[] c, int n) {
        int[] v = new int[n];
        int out = 0xFF;
        for (int s = 16; s >= 0; s -= 8) {
            for (int i = 0; i < n; i++) v[i] = c[i] >> s & 255;
            Arrays.sort(v);
            out = out << 8 | v[n / 2];
        }
        return out;
    }

    private static int rgb(long r, long g, long b) { return 0xFF000000 | (int) r << 16 | (int) g << 8 | (int) b; }

    static int distance(int a, int b) {
        return Math.abs((a >> 16 & 255) - (b >> 16 & 255)) + Math.abs((a >> 8 & 255) - (b >> 8 & 255)) + Math.abs((a & 255) - (b & 255));
    }
}
