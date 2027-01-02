package com.omran.screenar;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextDirectionHeuristics;
import android.text.TextPaint;
import android.text.TextUtils;
import android.view.View;

import com.omran.screenar.core.Box;
import com.omran.screenar.core.Label;

import java.util.Collections;
import java.util.List;

/**
 * نافذة واحدة ثابتة تملأ الشاشة وترسم كلّ الترجمات في إطار واحد. لا تُزال النافذة ولا تُضاف مع كلّ تغيير
 * (إزالة نافذة لكلّ سطر وإضافتها هي سبب الوميض المعتاد في تطبيقات الترجمة فوق الشاشة).
 */
final class OverlayView extends View {
    private static final float MIN_SCALE = 0.62f;
    private final Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final int[] origin = new int[2];
    private List<Label> labels = Collections.emptyList();

    OverlayView(Context c) {
        super(c);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
    }

    void show(List<Label> l) { labels = l; invalidate(); }

    @Override protected void onDraw(Canvas canvas) {
        getLocationOnScreen(origin);
        canvas.translate(-origin[0], -origin[1]);
        for (Label l : labels) {
            StaticLayout s = (StaticLayout) l.drawn;
            if (s == null) continue;
            float w = s.getWidth(), h = s.getHeight();
            float x = l.anchor == Label.LEFT ? l.ink.l : l.anchor == Label.RIGHT ? l.ink.r - w : (l.ink.l + l.ink.r - w) / 2f;
            float y = (l.ink.t + l.ink.b - h) / 2f;
            fill.setColor(l.background);
            canvas.save();
            if (l.clip != null) canvas.clipRect(0, l.clip.t, getWidth(), l.clip.b);
            canvas.drawRect(Math.min(x, l.ink.l) - 3, Math.min(y, l.ink.t) - 1, Math.max(x + w, l.ink.r) + 3, Math.max(y + h, l.ink.b) + 1, fill);
            canvas.translate(x, y);
            s.draw(canvas);
            canvas.restore();
        }
    }

    /** يُبنى على خيط القراءة: مقاس الأصل، ثمّ أصغر حتّى يسع المكان، ثمّ «…» في آخر الحلول. */
    static StaticLayout fit(Label l) {
        int maxW = Math.max(l.ink.w(), l.room.w());
        float lineH = l.ink.h() / (float) Math.max(1, l.lines);
        int lines = Math.max(l.lines, (int) (l.room.h() / Math.max(1f, lineH)));
        int maxH = Math.max(l.ink.h(), l.room.h()) + 2;
        TextPaint p = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(l.color);
        p.setTypeface(Typeface.DEFAULT);
        StaticLayout s = null;
        for (float k = 1f; k >= MIN_SCALE - 0.001f; k -= 0.076f) {
            p.setTextSize(l.textSize * k);
            int need = (int) Math.ceil(Layout.getDesiredWidth(l.arabic, p)) + 1;
            s = build(l.arabic, p, Math.min(need, maxW), lines, l.anchor);
            boolean cut = s.getLineCount() > lines || s.getEllipsisCount(s.getLineCount() - 1) > 0;
            if (!cut && s.getHeight() <= maxH) break;
        }
        return s;
    }

    private static StaticLayout build(String t, TextPaint p, int w, int lines, int anchor) {
        // فقرة عربيّة: NORMAL = يمين. من لزم يسار الشاشة تبدأ أسطره من يسارها.
        Layout.Alignment a = anchor == Label.CENTER ? Layout.Alignment.ALIGN_CENTER
                : anchor == Label.LEFT ? Layout.Alignment.ALIGN_OPPOSITE : Layout.Alignment.ALIGN_NORMAL;
        return StaticLayout.Builder.obtain(t, 0, t.length(), p, w).setAlignment(a).setIncludePad(false)
                .setTextDirection(TextDirectionHeuristics.RTL).setMaxLines(lines).setEllipsize(TextUtils.TruncateAt.END).build();
    }
}
