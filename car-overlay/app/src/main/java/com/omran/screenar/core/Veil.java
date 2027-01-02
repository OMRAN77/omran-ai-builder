package com.omran.screenar.core;

import java.util.List;

/**
 * نافذة ظهرت فوق ترجماتنا ولا يقول أندرويد إنّها تغطّيها (كاميرا لا يُلمس منها إلّا أزرارها): أتحجب ما تحتها أم هي شفّافة؟
 * الصورة تحكم: ما حول كلّ سطر بقي كما كان، أو أُعتم كلّه بقدر واحد، أو حلّ محلّه شيء آخر.
 */
public final class Veil {
    private Veil() {}

    private static final int SAME = 45, FLAT = 6, BUSY = 18, LEFT = 14;

    /** @param before إطارات السطور قبل ظهورها (Ground.edges)، وnow إطاراتها الآن بالترتيب نفسه. */
    public static boolean hides(List<int[]> before, List<int[]> now) {
        int same = 0, n = 0;
        double x = 0, y = 0, xx = 0, yy = 0, xy = 0;
        for (int i = 0; i < before.size(); i++) {
            int[] a = before.get(i), b = now.get(i);
            if (Ground.apart(a, b) <= SAME) same++;
            for (int k = 0; k < a.length; k++) {
                if (a[k] == 0 || b[k] == 0) continue;
                double p = gray(a[k]), q = gray(b[k]);
                n++; x += p; y += q; xx += p * p; yy += q * q; xy += p * q;
            }
        }
        if (n < 8 || same * 2 >= before.size()) return false;
        double was = xx / n - x / n * x / n, is = yy / n - y / n * y / n, both = xy / n - x / n * y / n;
        // كان سطحًا واحدًا: تعتيمه يُبقيه سطحًا واحدًا، والصورة لا.
        if (was < FLAT * FLAT) return is > BUSY * BUSY;
        // التعتيم يُبقي الفروق بنسبة واحدة: خطّ مستقيم بين القديم والجديد. وما بقي خارجه شيء آخر.
        double k = both / was;
        return k < 0.12 || is - k * both > LEFT * LEFT;
    }

    private static double gray(int c) { return ((c >> 16 & 255) * 3 + (c >> 8 & 255) * 6 + (c & 255)) / 10.0; }
}
