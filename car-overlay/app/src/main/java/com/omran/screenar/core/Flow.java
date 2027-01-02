package com.omran.screenar.core;

/**
 * قائمة تتحرّك وترجمتها معها. المراقب يقيس مقدار الحركة كلّ بضع عشرات من الأجزاء، والرسم كلّ إطار:
 * بين قياسين نُكمل المسار، وبعد آخر قياس نتوقّع موضعها من سرعتها، فلا تتأخّر العربيّة عن سطرها.
 */
public final class Flow {
    /** سكون بهذا الطول = توقّفت. */
    public static final long SETTLE_MS = 150;
    private static final int N = 24, AHEAD = 48, AHEAD_MAX = 150, SPAN = 45, STEP = 3;

    public final int window;
    public final Box area;
    /** نوافذ فوق القائمة (شريط سفليّ، حوار): لا تُرسم الترجمة عليها. */
    public volatile Box[] over = {};
    /** ضاع السطر الذي نقيس به: لا نعرف أين القائمة حتّى تُقرأ من جديد. */
    public volatile boolean lost;
    /** عنصر القائمة ومعلوماته، لقراءتها وحدها أثناء الحركة. */
    public volatile Object node;
    public volatile String pkg;
    public volatile boolean under;

    private final long[] t = new long[N];
    private final float[] x = new float[N], y = new float[N];
    private int n;
    private long lastMove = Long.MIN_VALUE / 2;

    public Flow(int window, Box area) { this.window = window; this.area = area; }

    /** @return هل تحرّكت منذ القياس السابق؟ */
    public synchronized boolean sample(long at, float px, float py) {
        if (n > 0 && at <= t[n - 1]) at = t[n - 1] + 1;
        boolean moved = n > 0 && (Math.abs(px - x[n - 1]) >= 1 || Math.abs(py - y[n - 1]) >= 1);
        if (moved) lastMove = at;
        // ساكنة: قياسان يكفيان، آخرهما الآن.
        if (!moved && n > 1 && x[n - 1] == x[n - 2] && y[n - 1] == y[n - 2]) { t[n - 1] = at; return false; }
        if (n == N) {
            System.arraycopy(t, 1, t, 0, N - 1);
            System.arraycopy(x, 1, x, 0, N - 1);
            System.arraycopy(y, 1, y, 0, N - 1);
            n--;
        }
        t[n] = at; x[n] = px; y[n] = py; n++;
        return moved;
    }

    /** مقدار الحركة التراكميّ في هذه اللحظة: {x, y}. */
    public synchronized float[] at(long when) {
        if (n == 0) return new float[]{0, 0};
        int e = n - 1;
        if (when >= t[e]) {
            int s = e;
            while (s > 0 && t[e] - t[s] < SPAN) s--;
            // القياس الأخير لم يتحرّك = وقفت: لا توقّع.
            if (s == e || (x[e] == x[e - 1] && y[e] == y[e - 1])) return new float[]{x[e], y[e]};
            // تطبيق بطيء الجواب: نتوقّع أبعد بقدر بطئه، وإلّا تخلّفت العربيّة بين جوابين.
            long ahead = Math.max(AHEAD, Math.min(AHEAD_MAX, 2 * (t[e] - t[e - 1])));
            float k = Math.min(when - t[e], ahead) / (float) (t[e] - t[s]);
            return new float[]{x[e] + (x[e] - x[s]) * k, y[e] + (y[e] - y[s]) * k};
        }
        if (when <= t[0]) return new float[]{x[0], y[0]};
        int i = e;
        while (t[i - 1] > when) i--;
        float k = (when - t[i - 1]) / (float) (t[i] - t[i - 1]);
        return new float[]{x[i - 1] + (x[i] - x[i - 1]) * k, y[i - 1] + (y[i] - y[i - 1]) * k};
    }

    public synchronized boolean active(long now) { return now - lastMove < SETTLE_MS; }
    /** منذ متى وقفت. */
    public synchronized long still(long now) { return now - lastMove; }
    public synchronized long lastSample() { return n == 0 ? 0 : t[n - 1]; }

    /** أغلب السطر داخل القائمة؟ */
    public boolean inside(Box b) { return b.clip(area).h() * 3 >= b.h() * 2 && b.clip(area).w() > 0; }

    /** كم تحرّك سطر بين قراءتين، وقد تقصّ حافّة القائمة أحد طرفيه. */
    public static int shift(int a1, int a2, int b1, int b2, int edge1, int edge2) {
        if (a2 - a1 == b2 - b1) return b1 - a1;
        boolean cutStart = a1 <= edge1 + 1 || b1 <= edge1 + 1;
        return cutStart ? b2 - a2 : b1 - a1;
    }

    /** انتقل كلّه؟ طرف واحد تغيّر = النصّ طال أو قصّته الحافّة، لا حركة. */
    public static boolean shifted(Box a, Box b) { return both(b.l - a.l, b.r - a.r) || both(b.t - a.t, b.b - a.b); }

    private static boolean both(int x, int y) { return Math.abs(x) > STEP && Math.abs(y) > STEP && (x > 0) == (y > 0); }
}
