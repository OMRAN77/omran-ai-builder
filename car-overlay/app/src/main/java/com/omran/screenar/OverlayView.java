package com.omran.screenar;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextDirectionHeuristics;
import android.text.TextPaint;
import android.text.TextUtils;
import android.view.View;
import android.view.animation.AnimationUtils;

import com.omran.screenar.core.Box;
import com.omran.screenar.core.Flow;
import com.omran.screenar.core.Ground;
import com.omran.screenar.core.Label;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.WeakHashMap;

/**
 * نافذة واحدة ثابتة تملأ الشاشة وترسم كلّ الترجمات في إطار واحد. لا تُزال النافذة ولا تُضاف مع كلّ تغيير
 * (إزالة نافذة لكلّ سطر وإضافتها هي سبب الوميض المعتاد في تطبيقات الترجمة فوق الشاشة).
 */
final class OverlayView extends View {
    private static final float MIN_SCALE = 0.62f, TINY_SCALE = 0.45f;
    private final Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG), picture = new Paint(Paint.FILTER_BITMAP_FLAG);
    private final RectF rect = new RectF();
    /** رقعة التدرّج صورة صغيرة تُمدّ على المستطيل فتذوب خاناتها. */
    private final Map<Ground, Bitmap> patches = new WeakHashMap<>();
    private final int[] origin = new int[2];
    private List<Label> labels = Collections.emptyList();

    OverlayView(Context c) {
        super(c);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
    }

    /** ما هو ظاهر الآن فعلًا: المحفوظ خارج حدود قائمته لا يُعدّ. */
    int count() { int n = 0; for (Label l : labels) if (seen(l)) n++; return n; }
    boolean draws(Label l) { return labels.contains(l) && seen(l); }

    private static boolean seen(Label l) {
        Flow f = l.flow;
        return f == null || (!f.lost && l.now(f.at(android.os.SystemClock.uptimeMillis())).ink.hits(f.area));
    }

    void show(List<Label> l) {
        labels = l;
        invalidate();
        if (BuildConfig.DEBUG) android.util.Log.d("ScreenArDraw", "drawn " + l.size() + " " + android.os.SystemClock.uptimeMillis());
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
        long frame = AnimationUtils.currentAnimationTimeMillis();
        boolean again = false;
        List<Label> moving = new ArrayList<>();
        for (Label l : labels) {
            if (l.drawn == null) continue;
            Flow f = l.flow;
            if (f != null && f.lost) continue;
            if (f != null && (f.active(frame) || l.now(f.at(frame)) != l)) { moving.add(l); again |= f.active(frame); continue; }
            box(canvas, l, 0, 0, 0);
            text(canvas, l, 0, 0);
        }
        // المتحرّك: الخلفيّات كلّها ثمّ النصوص، وكلّ خلفيّة أطول قليلًا بقدر السرعة فلا يطلّ الأصل من تحتها.
        StringBuilder log = BuildConfig.DEBUG && !moving.isEmpty() ? new StringBuilder() : null;
        for (int pass = 0; pass < 2; pass++) for (Label l : moving) {
            float[] p = l.flow.at(frame), q = l.flow.at(frame - 30);
            int x = Math.round(p[0] - l.baseX), y = Math.round(p[1] - l.baseY);
            if (!l.painted.move(x, y).hits(l.flow.area)) continue;
            if (pass == 0 && log != null) log.append(l.original).append('=').append(l.ink.t + y).append(';');
            if (pass == 0) box(canvas, l, x, y, Math.min(l.ink.h() * 6 / 10, (int) Math.hypot(p[0] - q[0], p[1] - q[1])));
            else text(canvas, l, x, y);
        }
        if (log != null) {
            android.util.Log.d("ScreenArFlow", "flow " + frame + " " + moving.get(0).flow.at(frame)[1]);
            android.util.Log.d("ScreenArFlow", "draw " + frame + " " + log);
        }
        if (again) postInvalidateOnAnimation();
    }

    private static void clip(Canvas c, Label l, int x, int y) {
        if (l.flow != null) {
            Box a = l.flow.area;
            c.clipRect(a.l, a.t, a.r, a.b);
            for (Box o : l.flow.over) c.clipOutRect(o.l, o.t, o.r, o.b);
        }
        if (l.clip != null && x == 0 && y == 0) c.clipRect(0, l.clip.t, 100_000, l.clip.b);
    }

    private void box(Canvas c, Label l, int x, int y, int more) {
        Ground g = l.ground;
        c.save();
        clip(c, l, x, y);
        // يُغطّى مكان الأصل وحده: ما زاد من العربيّة عنه يقع على فراغ، والصندوق تحته يُرى فوق صورة أو حافّة بطاقة.
        Box ink = l.ink;
        if (g != null && g.wide) ink = l.painted;
        rect.set(ink.l - 3 + x, ink.t - 1 + y - more, ink.r + 3 + x, ink.b + 1 + y + more);
        if (g != null && g.patch != null) {
            Bitmap b = patches.get(g);
            if (b == null) patches.put(g, b = Bitmap.createBitmap(g.patch, Ground.COLS, Ground.ROWS, Bitmap.Config.ARGB_8888));
            picture.setAlpha(l.alpha);
            c.clipRect(rect);
            rect.set(l.painted.l + x, l.painted.t + y - more, l.painted.r + x, l.painted.b + y + more);
            c.drawBitmap(b, null, rect, picture);
        } else {
            fill.setColor(g != null ? g.background : l.background);
            fill.setAlpha(l.alpha);
            c.drawRect(rect, fill);
        }
        c.restore();
    }

    private static void text(Canvas c, Label l, int x, int y) {
        StaticLayout s = (StaticLayout) l.drawn;
        c.save();
        clip(c, l, x, y);
        c.translate(x(l, s) + x, y(l, s) + y);
        s.draw(c);
        c.restore();
    }

    /** يُبنى على خيط القراءة: مقاس الأصل، ثمّ أصغر حتّى يسع المكان، ثمّ سطران إن وسعهما الزرّ، ثمّ «…» في آخر الحلول. */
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
        boolean cut = true;
        for (float k = 1f; k >= MIN_SCALE - 0.001f; k -= 0.076f) {
            p.setTextSize(l.textSize * k);
            int need = (int) Math.ceil(Layout.getDesiredWidth(l.arabic, p)) + 1;
            s = build(l.arabic, p, Math.min(need, maxW), lines, l.anchor);
            // كلمة انكسرت على سطرين («المنز/ل») مقطوعة ولو وسعها المكان.
            cut = s.getLineCount() > lines || s.getEllipsisCount(s.getLineCount() - 1) > 0 || word(l.arabic, p) > maxW;
            if (!cut && s.getHeight() <= maxH) return s;
        }
        if (!cut) return s;
        if (l.arabic.indexOf(' ') < 0) {
            // كلمة واحدة لا تسعها خانتها: أصغر قليلًا خير من كسرها، ثمّ تخرج عن خانتها بأصغر مقاس.
            float w = word(l.arabic, p);
            if (w > maxW) p.setTextSize(Math.max(l.textSize * TINY_SCALE, p.getTextSize() * maxW / (w + 1)));
            return build(l.arabic, p, (int) Math.ceil(word(l.arabic, p)) + 1, 1, l.anchor);
        }
        for (float k = 1f; k >= MIN_SCALE - 0.001f; k -= 0.076f) {
            p.setTextSize(l.textSize * k);
            if (word(l.arabic, p) > maxW) continue;   // لا تُقطع كلمة في وسطها
            StaticLayout more = build(l.arabic, p, maxW, lines + 1, l.anchor);
            if (more.getEllipsisCount(more.getLineCount() - 1) == 0 && more.getHeight() <= maxH) return more;
        }
        float w = word(l.arabic, p);
        if (w <= maxW) return s;
        p.setTextSize(Math.max(l.textSize * TINY_SCALE, p.getTextSize() * maxW / (w + 1)));
        return build(l.arabic, p, Math.max(maxW, (int) Math.ceil(word(l.arabic, p)) + 1), lines + 1, l.anchor);
    }

    /** أعرض كلمة بهذا المقاس. */
    private static float word(String s, TextPaint p) {
        float most = 0;
        for (String w : s.split(" ")) most = Math.max(most, Layout.getDesiredWidth(w, p));
        return most;
    }

    private static StaticLayout build(String t, TextPaint p, int w, int lines, int anchor) {
        // فقرة عربيّة: NORMAL = يمين. من لزم يسار الشاشة تبدأ أسطره من يسارها.
        Layout.Alignment a = anchor == Label.CENTER ? Layout.Alignment.ALIGN_CENTER
                : anchor == Label.LEFT ? Layout.Alignment.ALIGN_OPPOSITE : Layout.Alignment.ALIGN_NORMAL;
        return StaticLayout.Builder.obtain(t, 0, t.length(), p, w).setAlignment(a).setIncludePad(false)
                .setTextDirection(TextDirectionHeuristics.RTL).setMaxLines(lines).setEllipsize(TextUtils.TruncateAt.END).build();
    }
}
