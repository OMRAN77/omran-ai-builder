package com.omran.screenar.core;

import java.util.List;

/** أين تقف العربيّة: تلزم الطرف الذي لزمه الأصل، وتمتدّ في الفراغ وحده حتّى أوّل عنصر مجاور. */
public final class Placement {
    private Placement() {}

    private static final int GUTTER = 8;

    public static int anchor(Box ink, Box node, Box parent, boolean rtl) {
        Box frame = node.w() - ink.w() > 8 ? node : parent;
        int left = Math.max(0, ink.l - frame.l), right = Math.max(0, frame.r - ink.r);
        // إطار ملتصق بالنصّ من الجهتين لا يدلّ على توسيط: نتبع اتّجاه الشاشة.
        if (left <= 8 && right <= 8) return rtl ? Label.RIGHT : Label.LEFT;
        if (Math.abs(left - right) <= Math.max(6, frame.w() * 3 / 100)) return Label.CENTER;
        return left < right ? Label.LEFT : Label.RIGHT;
    }

    public static Box room(Box ink, Box node, Box parent, int anchor, List<Box> others) {
        int l = Math.min(node.l, parent.l), r = Math.max(node.r, parent.r);
        for (Box o : others) {
            if (!o.sameRow(ink) || o.hits(ink)) continue;
            if (o.r <= ink.l) l = Math.max(l, Math.min(ink.l, o.r + GUTTER));
            else if (o.l >= ink.r) r = Math.min(r, Math.max(ink.r, o.l - GUTTER));
        }
        if (anchor == Label.LEFT) l = ink.l;
        else if (anchor == Label.RIGHT) r = ink.r;
        else {
            int half = Math.min((ink.l + ink.r) / 2 - l, r - (ink.l + ink.r) / 2);
            half = Math.max(half, (ink.w() + 1) / 2);
            l = (ink.l + ink.r) / 2 - half;
            r = (ink.l + ink.r) / 2 + half;
        }
        return new Box(l, Math.min(node.t, ink.t), r, Math.max(node.b, ink.b));
    }
}
