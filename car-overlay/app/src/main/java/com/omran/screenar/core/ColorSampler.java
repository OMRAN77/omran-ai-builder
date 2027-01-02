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
        return new int[]{bg, 0xFF000000 | (int) (r / n) << 16 | (int) (g / n) << 8 | (int) (b / n)};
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

    /** لون الحروف كما هو ما دام مقروءًا على هذه الخلفيّة. */
    public static int readable(int fg, int bg) {
        if (distance(fg, bg) >= MIN_CONTRAST * 2) return fg;
        return (bg >> 16 & 255) + (bg >> 8 & 255) + (bg & 255) > 382 ? 0xFF16181C : 0xFFF2F3F5;
    }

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
