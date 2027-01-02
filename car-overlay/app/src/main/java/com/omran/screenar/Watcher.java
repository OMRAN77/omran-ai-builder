package com.omran.screenar;

import android.graphics.Rect;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityNodeInfo;

import com.omran.screenar.core.Box;
import com.omran.screenar.core.Label;
import com.omran.screenar.core.Motion;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * يكشف أنّ قائمة بدأت تتحرّك دون انتظار أندرويد: خبر التمرير يصل بعد 100 م.ث على الأقلّ، وقوائم كثيرة لا ترسله.
 * منذ نزول الإصبع يسأل سطرين من كلّ قائمة «أين أنت؟» مرّة كلّ 25 م.ث، على خيط لا تعطّله القراءة.
 */
final class Watcher {
    interface Found { void moved(int window, Box area); }

    private static final int TICK = 25, PER_LIST = 2, LOOSE = 6, TOUCH_MS = 4000;

    private static final class Anchor { int window; Box area, at; AccessibilityNodeInfo node; }

    private final HandlerThread thread = new HandlerThread("screen-watch");
    final Handler handler;
    private final Found found;
    private volatile List<Anchor> anchors = new ArrayList<>();
    private long until, lastTick;
    private boolean running;
    private volatile boolean touch;
    volatile int seen;
    volatile long cost;

    Watcher(Found found) {
        this.found = found;
        thread.start();
        handler = new Handler(thread.getLooper());
        beat();
    }

    void stop() { handler.removeCallbacksAndMessages(null); thread.quitSafely(); }

    /** سطران من وسط كلّ قائمة (طرفها مقصوص)، وستّة موزّعة ممّا لا قائمة له. */
    void follow(List<Label> labels) {
        Map<String, List<Label>> lists = new LinkedHashMap<>();
        for (Label l : labels) if (l.node != null && l.spot != null) lists.computeIfAbsent(l.windowId + "|" + l.area, k -> new ArrayList<>()).add(l);
        List<Anchor> next = new ArrayList<>();
        for (List<Label> g : lists.values()) {
            g.sort(java.util.Comparator.comparingInt((Label l) -> l.spot.t).thenComparingInt(l -> l.spot.l));
            int want = Math.min(g.size(), g.get(0).area == null ? LOOSE : PER_LIST);
            for (int i = 1; i <= want; i++) {
                Label l = g.get(Math.min(g.size() - 1, g.size() * i / (want + 1)));
                Anchor a = new Anchor();
                a.window = l.windowId; a.area = l.area; a.at = l.spot; a.node = (AccessibilityNodeInfo) l.node;
                next.add(a);
            }
        }
        anchors = next;
    }

    /** نزل إصبع: راقب حتّى يبدأ السحب، ولو تأخّر. */
    void touched() { touch = true; handler.postAtFrontOfQueue(() -> start(TOUCH_MS)); }

    /** تغيّر شيء على الشاشة: نظرة واحدة، لا أكثر من عشر في الثانية. */
    void glance() { handler.post(() -> { if (!running && SystemClock.uptimeMillis() - lastTick > 100) start(0); }); }

    /** شاشة لا تخبرنا بنزول الإصبع أبدًا: نظرة ثماني مرّات في الثانية بدلًا منه، حتّى تصل أوّل لمسة. */
    private void beat() {
        if (touch) return;
        if (!running && !anchors.isEmpty()) start(0);
        handler.postDelayed(this::beat, 120);
    }

    private void start(long ms) {
        until = Math.max(until, SystemClock.uptimeMillis() + ms);
        if (running) return;
        running = true;
        tick();
    }

    private void tick() {
        long start = lastTick = SystemClock.uptimeMillis();
        if (look()) until = Math.max(until, SystemClock.uptimeMillis() + 2 * Motion.SETTLE_MS);
        cost = SystemClock.uptimeMillis() - start;
        // نصف الوقت على الأكثر: كلّ سؤال ينتظر خيط واجهة التطبيق.
        if (SystemClock.uptimeMillis() < until) handler.postDelayed(this::tick, Math.max(TICK, cost));
        else running = false;
    }

    private boolean look() {
        List<Anchor> loose = new ArrayList<>();
        List<String> done = new ArrayList<>();
        boolean any = false;
        List<Anchor> now = anchors;
        Box strip = null;
        int window = 0;
        for (Anchor a : now) {
            String list = a.window + "|" + a.area;
            if (a.node == null || done.contains(list)) continue;
            Rect r = new Rect();
            try {
                if (!a.node.refresh()) { a.node = null; continue; }   // زال: القراءة التالية تقرّر
            } catch (RuntimeException e) {
                a.node = null;
                continue;
            }
            a.node.getBoundsInScreen(r);
            Box at = new Box(r.left, r.top, r.right, r.bottom), was = a.at;
            a.at = at;
            if (!Motion.shifted(was, at)) continue;
            any = true;
            seen++;
            if (a.area != null) { done.add(list); found.moved(a.window, a.area); continue; }
            loose.add(a);
            if (strip != null && window != a.window) { found.moved(window, strip); strip = null; }
            Box both = new Box(Math.min(was.l, at.l), Math.min(was.t, at.t), Math.max(was.r, at.r), Math.max(was.b, at.b));
            strip = strip == null ? both : new Box(Math.min(strip.l, both.l), Math.min(strip.t, both.t), Math.max(strip.r, both.r), Math.max(strip.b, both.b));
            window = a.window;
        }
        // سطر واحد يتحرّك وحده (نصّ يمرّ) يُخفى وحده؛ اثنان أو أكثر: العمود كلّه يتحرّك.
        if (strip != null) found.moved(window, loose.size() == 1 ? strip : new Box(strip.l, -10_000, strip.r, 10_000));
        return any;
    }
}
