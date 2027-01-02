package com.omran.screenar.core;

/** لون الخلفيّة ولون الحروف من بكسلات النصّ الأصليّ، كي تبدو الترجمة من الشاشة نفسها لا لاصقًا عليها. */
public final class ColorSampler {
    private ColorSampler() {}

    private static final int MIN_CONTRAST = 90;

    /** @return {خلفيّة، حروف} أو null إن لم يكن في المكان نصّ واضح (صفحة في منتصف حركتها). */
    public static int[] sample(int[] px) {
        if (px.length < 16) return null;
        int[] count = new int[4096];
        for (int p : px) count[bucket(p)]++;
        int top = 0;
        for (int i = 1; i < 4096; i++) if (count[i] > count[top]) top = i;
        int bg = average(px, top);

        int[] byDistance = new int[766];
        for (int p : px) byDistance[distance(p, bg)]++;
        // أبعد ٣٪ من البكسلات عن الخلفيّة = قلب الحرف لا حافته المنعّمة.
        int need = Math.max(4, px.length * 3 / 100), cut = 765, seen = 0;
        while (cut > 0 && (seen += byDistance[cut]) < need) cut--;
        if (cut < MIN_CONTRAST) return null;
        long r = 0, g = 0, b = 0;
        int n = 0;
        for (int p : px) if (distance(p, bg) >= cut) { r += p >> 16 & 255; g += p >> 8 & 255; b += p & 255; n++; }
        return new int[]{bg, readable(0xFF000000 | (int) (r / n) << 16 | (int) (g / n) << 8 | (int) (b / n), bg)};
    }

    /** لون السطح الواحد حول الترجمة، أو 0 إن كان صورة أو تدرّجًا بلا لون غالب. */
    public static int surface(int[] px) {
        if (px.length < 16) return 0;
        int[] count = new int[4096];
        for (int p : px) count[bucket(p)]++;
        int top = 0, same = 0;
        for (int i = 1; i < 4096; i++) if (count[i] > count[top]) top = i;
        int bg = average(px, top);
        for (int p : px) if (distance(p, bg) <= 24) same++;
        return same * 100 >= px.length * 55 ? bg : 0;
    }

    private static final float CLEAR = 3.2f, WANTED = 4.5f, LEAST = 2.1f;
    private static final int DARK = 0xFF101216, LIGHT = 0xFFFFFFFF;

    /**
     * لون الحروف كما هو ما دام مقروءًا على هذه الخلفيّة. الباهت (رماديّ على زرّ أبيض) يُقوّى باللون نفسه حتّى يُقرأ،
     * والأبيض على سماء بيضاء لا يقوّيه شيء فيصير داكنًا.
     */
    public static int readable(int fg, int bg) {
        if (contrast(fg, bg) >= CLEAR) return fg;
        int end = light(fg) >= light(bg) ? LIGHT : DARK;
        if (contrast(end, bg) < LEAST) return end == LIGHT ? DARK : LIGHT;
        for (int k = 1; k < 8; k++) { int c = mix(fg, end, k / 8f); if (contrast(c, bg) >= WANTED) return c; }
        return end;
    }

    /** نسبة التباين كما تراها العين: 1 لا يُقرأ، و21 أسود على أبيض. */
    static float contrast(int a, int b) {
        double x = light(a) + 0.05, y = light(b) + 0.05;
        return (float) (Math.max(x, y) / Math.min(x, y));
    }

    private static double light(int c) { return 0.2126 * linear(c >> 16 & 255) + 0.7152 * linear(c >> 8 & 255) + 0.0722 * linear(c & 255); }
    private static double linear(int v) { double x = v / 255.0; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }

    private static int mix(int a, int b, float k) {
        int out = 0xFF;
        for (int s = 16; s >= 0; s -= 8) out = out << 8 | Math.round((a >> s & 255) * (1 - k) + (b >> s & 255) * k);
        return out;
    }

    /** سطحان مختلفان، لا درجة من لون واحد. */
    public static boolean far(int a, int b) { return distance(a, b) > 90; }

    public static boolean differ(int a, int b) { return distance(a, b) > 9; }

    private static int bucket(int p) { return (p >> 20 & 15) << 8 | (p >> 12 & 15) << 4 | (p >> 4 & 15); }

    private static int average(int[] px, int bucket) {
        long r = 0, g = 0, b = 0;
        int n = 0;
        for (int p : px) if (bucket(p) == bucket) { r += p >> 16 & 255; g += p >> 8 & 255; b += p & 255; n++; }
        return 0xFF000000 | (int) (r / n) << 16 | (int) (g / n) << 8 | (int) (b / n);
    }

    private static int distance(int a, int b) {
        return Math.abs((a >> 16 & 255) - (b >> 16 & 255)) + Math.abs((a >> 8 & 255) - (b >> 8 & 255)) + Math.abs((a & 255) - (b & 255));
    }
}
