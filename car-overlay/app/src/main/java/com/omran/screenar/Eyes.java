package com.omran.screenar;

import android.graphics.Bitmap;
import android.graphics.Rect;
import android.os.Handler;
import android.util.Log;

import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import com.omran.screenar.core.Box;
import com.omran.screenar.core.ColorSampler;
import com.omran.screenar.core.Flow;
import com.omran.screenar.core.Ground;
import com.omran.screenar.core.Label;
import com.omran.screenar.core.Placement;
import com.omran.screenar.core.Sightings;
import com.omran.screenar.core.TextRules;

import java.io.PrintWriter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * يقرأ من الصورة ما يراه المالك ولا يقوله أندرويد: كتابة مرسومة داخل مشهد ثلاثيّ الأبعاد، أو أزرار رسمها التطبيق بيده.
 * داخل الجهاز، ولا تُحفظ صورة. يُترجم منه ما نعرفه وحده (القاموس وما تُرجم من قبل): على الخريطة أسماء شوارع، وفي الكاميرا لافتات.
 * كلّه على خيط القراءة، إلّا القراءة البصريّة نفسها فعلى خيطها.
 */
final class Eyes {
    private static final int WATCH_MS = 1200, MOVED = 45, REST_MS = 1500, REST_MOST = 4000;
    /** بعد كلّ قراءة لصفحة لم تتغيّر ننتظر أطول: مشهد يكتمل رسمه متأخّرًا لا يخبرنا. */
    private static final int[] GAPS = {900, 1800, 4000, 8000, 15000, 30000};

    private static final class Sight { Label label; int[] edges, proof; long since; boolean lively; }

    /** قراءة الصورة ثقيلة، وقراءة النصوص ورسمها لا ينتظرانها: خيوطها تتأخّر عنهما قليلًا. (10 فأكثر تحبسها في أبطأ الأنوية.) */
    private final java.util.concurrent.ThreadPoolExecutor slow = new java.util.concurrent.ThreadPoolExecutor(1, 1, 30, java.util.concurrent.TimeUnit.SECONDS, new java.util.concurrent.LinkedBlockingQueue<>(), r -> new Thread(() -> {
        android.os.Process.setThreadPriority(4);
        r.run();
    }, "screen-eyes"));
    { slow.allowCoreThreadTimeOut(true); }
    private final TextRecognizer reader = TextRecognition.getClient(new TextRecognizerOptions.Builder().setExecutor(slow).build());
    private final Book book;
    private final Handler work;
    private final Runnable changed;
    private final List<Sight> sights = new ArrayList<>();
    private final Map<String, Long> dropped = new HashMap<>();
    private Set<String> keys = new HashSet<>();
    private int window = -1, step, ticket;
    private boolean ours, busy;
    private long due = Long.MAX_VALUE, lastWatch, lastLook;
    private Bitmap held;
    /** منذ متى والصفحة هي هي. */
    private long since;
    private int reads;
    private long took;
    /** للشاشة: هل تعمل القراءة البصريّة على هذا الجهاز، وما وجدت. */
    static volatile String report = "";

    Eyes(Book book, Handler work, Runnable changed) { this.book = book; this.work = work; this.changed = changed; }

    void stop() { reader.close(); }   // لا يُقفل الخيط بيدنا: صورة تُقرأ الآن قد ترسل إليه عملًا بعد الإقفال

    void reset() { sights.clear(); ticket++; window = -1; keys = new HashSet<>(); }

    /** بعد كلّ قراءة كاملة: أهي الصفحة نفسها؟ */
    void page(int front, Set<String> now, boolean inScope, long at) {
        ours = inScope;
        if (!Sightings.samePage(window == front, keys, now)) {
            sights.clear();
            ticket++;
            step = 0;
            since = at;
            due = at + 300;
        } else if (!now.equals(keys)) {
            soon(at, 500);
        }
        window = front;
        keys = now;
    }

    /** صفحة فيها سطر لا يُقاس أبدًا (أيقونة اسمها مخفيّ) أو رقم لا يكفّ: ننتظر الباقي ثانيتين لا إلى الأبد. */
    boolean waited(long at) { return at - since > 2000; }

    void touched(long at) { step = Math.min(step, 1); soon(at, 700); }

    private void soon(long at, int wait) { due = Math.min(due, Math.max(lastLook + Math.max(REST_MS, Math.min(took * 2, REST_MOST)), at + wait)); }

    /** قائمة تتحرّك: ما قُرئ فوقها من الصورة لا يمشي معها، فيزول ويُقرأ بعد وقوفها. */
    void moving(Flow f) {
        if (f == null) return;
        ticket++;
        if (sights.removeIf(s -> s.label.ink.hits(f.area))) due = 0;
    }

    /** @return صفر: نحتاج لقطة الآن؛ وإلّا كم بقي؛ أو MAX: لا شيء ننتظره. */
    long wants(boolean calm, long at) {
        if (!ours || !calm || busy) return Long.MAX_VALUE;
        long next = sights.isEmpty() ? due : Math.min(due, lastWatch + WATCH_MS);
        return next == Long.MAX_VALUE ? next : Math.max(0, next - at);
    }

    /** ما يُرسم منها فوق ترجمات هذه القراءة. سطر صار أندرويد يقوله يُترك له. */
    List<Label> labels(List<Label> drawn) {
        sights.removeIf(s -> { for (Label l : drawn) if (l.painted != null && l.painted.hits(s.label.ink)) return true; return false; });
        List<Label> out = new ArrayList<>();
        for (Sight s : sights) out.add(s.label);
        return out;
    }

    int count() { return sights.size(); }
    boolean holds(Bitmap b) { return held == b; }

    void dump(PrintWriter out) { for (Sight s : new ArrayList<>(sights)) out.println("  o " + s.label.original + " => " + s.label.arabic + " " + s.label.ink); }

    /** لقطة والشاشة هادئة وكلّ ترجماتنا مرسومة فيها. */
    void look(Bitmap shot, List<Label> drawn, List<Box> kept, long at) {
        lastWatch = at;
        if (watch(shot, at)) { changed.run(); return; }
        if (busy || at < due) return;
        busy = true;
        held = shot;
        lastLook = at;
        int mine = ticket;
        List<Box> taken = new ArrayList<>(kept);
        for (Label l : drawn) if (l.painted != null) taken.add(l.painted);
        reader.process(InputImage.fromBitmap(shot, 0)).addOnCompleteListener(work::post, t -> {
            busy = false;
            held = null;
            long end = android.os.SystemClock.uptimeMillis();
            took = end - at;   // جهاز مشغول: الراحة بقدر التعب
            due = end + Math.max(GAPS[Math.min(step++, GAPS.length - 1)], took * 3);
            reads++;
            if (!t.isSuccessful()) Log.w(Book.TAG, "eyes: " + t.getException());
            else if (mine != ticket) due = end + 200;
            else if (find(shot, t.getResult(), drawn, taken, end)) step = Math.min(step, 2);
            report = reads + " مرّة، الأخيرة " + (end - at) + " م.ث، " + (t.isSuccessful() ? t.getResult().getTextBlocks().size() + " كتلة، " + sights.size() + " معروف" : "تعذّرت: " + t.getException());
            if (BuildConfig.DEBUG) Log.d(Book.TAG, "eyes " + (end - at) + "ms, " + sights.size() + " seen");
            shot.recycle();
            changed.run();
        });
    }

    /** أما زال كلّ ما رسمناه فوق نصّه؟ @return زال بعضها. */
    private boolean watch(Bitmap shot, long at) {
        boolean gone = sights.removeIf(s -> {
            if (at - s.since < 400) return false;   // لم يصل رسمه إلى اللقطة بعد
            if (Ground.apart(s.edges, ScreenService.edges(shot, s.label.painted)) <= MOVED) {
                if (s.lively) return false;
                Box p = s.label.ink;
                int[] px = ScreenService.pixels(shot, p.l, p.t, p.r, p.b);
                if (s.proof == null) { s.proof = px; return false; }
                if (!Sightings.changed(s.proof, px)) return false;
            }
            dropped.put(s.label.original + s.label.ink.t / 24, at);
            return true;
        });
        if (gone) { step = 0; due = at + 150; }
        dropped.values().removeIf(t -> at - t > 8000);
        return gone;
    }

    private boolean find(Bitmap shot, Text text, List<Label> drawn, List<Box> taken, long at) {
        List<Sightings.Line> lines = new ArrayList<>();
        for (Text.TextBlock b : text.getTextBlocks()) {
            for (Text.Line l : b.getLines()) {
                List<Sightings.Line> parts = new ArrayList<>();
                for (Text.Element e : l.getElements()) parts.add(new Sightings.Line(e.getText(), box(e.getBoundingBox())));
                lines.addAll(Sightings.join(parts));
            }
        }
        boolean any = false;
        for (Sightings.Line l : Sightings.known(lines, s -> TextRules.isEnglish(s) && s.length() > 2 ? book.known(s) : null)) {
            Box ink = new Box(l.box.l - 3, l.box.t - 2, l.box.r + 3, l.box.b + 2);
            if (hits(ink, taken)) continue;
            boolean mine = false;
            for (Sight s : sights) mine |= s.label.painted.hits(ink);
            if (mine) continue;
            int[] style = ColorSampler.sample(ScreenService.pixels(shot, ink.l, ink.t, ink.r, ink.b));
            if (style == null) continue;
            List<Box> around = new ArrayList<>(taken);
            for (Sightings.Line o : lines) if (!o.box.hits(ink)) around.add(o.box);
            int more = 12 + ink.w() / 5;
            Box room = Placement.room(ink, ink, new Box(ink.l - more, ink.t, ink.r + more, ink.b), Label.CENTER, around);
            Label x = new Label(-1, l.text, l.arabic, ink, room, Label.CENTER, l.lines, Sightings.size(l), style[0], style[1]);
            x.alpha = Sightings.alpha(style[0], style[1]);
            OverlayView.prepare(x);
            Sight s = new Sight();
            s.label = x;
            s.since = at;
            s.edges = ScreenService.edges(shot, x.painted);
            List<Label> ours = new ArrayList<>(drawn);
            for (Sight o : sights) ours.add(o.label);
            x.ground = Ground.of(ScreenService.edges(shot, x.painted, ours), style[1], style[0], x.painted.w(), x.painted.h());
            // سقط قبل قليل وعاد كما هو: خلفيّته هي التي تتحرّك، فلا يُسقط بها ثانية.
            s.lively = dropped.containsKey(x.original + ink.t / 24);
            sights.add(s);
            any = true;
        }
        return any;
    }

    private static boolean hits(Box b, List<Box> all) {
        for (Box o : all) { Box c = b.clip(o); if (!c.empty() && c.w() * c.h() * 5 > b.w() * b.h()) return true; }
        return false;
    }

    private static Box box(Rect r) { return r == null ? new Box(0, 0, 0, 0) : new Box(r.left, r.top, r.right, r.bottom); }
}
