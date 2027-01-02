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

    /** ما هو مرسوم الآن فعلًا. */
    int count() { return labels.size(); }
    boolean draws(Label l) { return labels.contains(l); }

    void show(List<Label> l) {
        labels = l;
        invalidate();
        if (BuildConfig.DEBUG) android.util.Log.d("ScreenArDraw", "drawn " + l.size() + " " + android.os.SystemClock.uptimeMillis());
    }

    /** أوّل خبر عن تمرير: تختفي ترجمته في الإطار التالي دون انتظار قراءة. */
    void hide(int window, Box area) {
        List<Label> rest = new java.util.ArrayList<>();
        for (Label l : labels) if (l.windowId != window || (area != null && !area.hits(l.ink))) rest.add(l);
        if (rest.size() < labels.size()) show(rest);
    }

    /** النافذة لا تُلمس، لكنّها تُخبَر أنّ إصبعًا نزل (بلا مكانه): قد يبدأ تمرير. */
    Runnable onTouch = () -> {};

    @Override public boolean onTouchEvent(android.view.MotionEvent e) {
        if (e.getActionMasked() == android.view.MotionEvent.ACTION_OUTSIDE) onTouch.run();
        return false;
    }

    @Override protected void onDraw(Canvas canvas) {
        getLocationOnScreen(origin);
        canvas.translate(-origin[0], -origin[1]);
        for (Label l : labels) {
            StaticLayout s = (StaticLayout) l.drawn;
            if (s == null) continue;
            fill.setColor(l.background);
            canvas.save();
            if (l.clip != null) canvas.clipRect(0, l.clip.t, getWidth(), l.clip.b);
            canvas.drawRect(l.painted.l, l.painted.t, l.painted.r, l.painted.b, fill);
            canvas.translate(x(l, s), y(l, s));
            s.draw(canvas);
            canvas.restore();
        }
    }

    /** يُبنى على خيط القراءة: مقاس الأصل، ثمّ أصغر حتّى يسع المكان، ثمّ «…» في آخر الحلول. */
    static void prepare(Label l) {
        StaticLayout s = fit(l);
        int x = x(l, s), y = y(l, s);
        l.painted = new Box(Math.min(x, l.ink.l) - 3, Math.min(y, l.ink.t) - 1, Math.max(x + s.getWidth(), l.ink.r) + 3, Math.max(y + s.getHeight(), l.ink.b) + 1);
        l.drawn = s;
    }

    private static int x(Label l, StaticLayout s) {
        return l.anchor == Label.LEFT ? l.ink.l : l.anchor == Label.RIGHT ? l.ink.r - s.getWidth() : (l.ink.l + l.ink.r - s.getWidth()) / 2;
    }

    private static int y(Label l, StaticLayout s) { return (l.ink.t + l.ink.b - s.getHeight()) / 2; }

    private static StaticLayout fit(Label l) {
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
