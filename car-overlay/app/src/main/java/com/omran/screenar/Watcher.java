package com.omran.screenar;

import android.graphics.Rect;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityNodeInfo;

import com.omran.screenar.core.Asker;
import com.omran.screenar.core.Box;
import com.omran.screenar.core.Flow;
import com.omran.screenar.core.Label;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * يتبع القوائم وهي تتحرّك، دون انتظار أندرويد: خبر التمرير يصل بعد 100 م.ث على الأقلّ، وقوائم كثيرة لا ترسله.
 * منذ نزول الإصبع يسأل سطرًا من كلّ قائمة «أين أنت؟» ويكتب الجواب في Flow، والرسم يحرّك الترجمة به.
 */
final class Watcher {
    interface Listener {
        /** تحرّكت قائمة (كلّ قياس). */
        void moved();
        /** بدأت أو وقفت أو ضاع أثرها: تلزم قراءة. */
        void changed();
    }

    private static final int TICK = 25, MOVING_TICK = 12, LOOSE = 6, TOUCH_MS = 4000, EVENT_MS = 600, LOST_MS = 250, BEAT = 120;
    /** الجواب موضع آخر إطار رُسم، وعمره نصف إطار وسطيًّا. */
    static final int AGE = 8;

    private static final class Group { Flow flow; List<Label> labels = new ArrayList<>(); Label anchor; boolean running; }

    private final HandlerThread thread = new HandlerThread("screen-watch");
    private final Handler handler;
    private final Listener listener;
    private final Map<String, Flow> flows = new ConcurrentHashMap<>();
    private final Set<String> learned = ConcurrentHashMap.newKeySet();
    private Map<Flow, Group> groups = new LinkedHashMap<>();
    private List<Label> loose = new ArrayList<>();
    private volatile Flow active;
    private long until, lastTick, ticks;
    private boolean running;
    volatile int seen, lostTimes;
    final Asker asker = new Asker("screen-look", 400, 1600);
    volatile long cost;

    Watcher(Listener l) {
        listener = l;
        thread.start();
        handler = new Handler(thread.getLooper());
        beat();
    }

    void stop() { handler.removeCallbacksAndMessages(null); handler.post(asker::stop); thread.quitSafely(); }

    /**
     * القائمة التي هذا مكانها. تبقى هي نفسها بين القراءات فيبقى حسابها متّصلًا. إلّا إن ضاع أثرها: حساب جديد للمقروء الآن،
     * والقديم يسقط بما عليه — ولو بقي الضائع نفسه لسقط كلّ ما يُقرأ بعده وبقيت القائمة إنجليزيّة.
     */
    Flow flow(int window, Box area) {
        if (flows.size() > 60) flows.values().removeIf(f -> !f.active(now()));
        return flows.compute(window + "|" + area, (k, f) -> f == null || f.lost ? new Flow(window, area) : f);
    }

    /** قائمة لا تقول إنّها تُمرَّر، عرفناها حين تحرّكت. */
    boolean isList(int window, Box area) { return learned.contains(window + "|" + area); }

    /** للاختبار: يفقد أثر كلّ القوائم كما يحدث مع سحبة خاطفة. */
    void lose() { handler.post(() -> { for (Flow f : flows.values()) f.lost = true; lostTimes++; listener.changed(); }); }

    Flow active() {
        Flow f = active;
        return f != null && f.active(now()) ? f : null;
    }

    void follow(List<Label> labels) {
        List<Label> copy = new ArrayList<>(labels);
        handler.post(() -> group(copy));
    }

    private void group(List<Label> labels) {
        Map<Flow, Group> next = new LinkedHashMap<>();
        List<Label> free = new ArrayList<>();
        for (Label l : labels) {
            if (l.node == null || l.spot == null) continue;
            if (l.flow == null) { free.add(l); continue; }
            Group g = next.get(l.flow);
            if (g == null) {
                g = new Group();
                g.flow = l.flow;
                Group old = groups.get(l.flow);
                if (old != null) { g.running = old.running; g.anchor = old.anchor; }
                next.put(l.flow, g);
            }
            g.labels.add(l);
        }
        for (Group g : next.values()) { if (!g.labels.contains(g.anchor)) g.anchor = null; }
        groups = next;
        loose = free;
    }

    /** نزل إصبع: راقب حتّى يبدأ السحب، ولو تأخّر. */
    void touched() { handler.postAtFrontOfQueue(() -> start(TOUCH_MS)); }

    /** خبر تمرير (عجلة المقود، أو سحب طال). */
    void announced() { handler.post(() -> start(EVENT_MS)); }

    /** تغيّر شيء على الشاشة: نظرة واحدة، لا أكثر من عشر في الثانية. */
    void glance() { handler.post(() -> { if (!running && now() - lastTick > 100) start(0); }); }

    /**
     * نظرة ثماني مرّات في الثانية ولو لم يُخبرنا أحد بشيء: شاشة لا تقول إنّ إصبعًا نزل، وإصبع بقي على القائمة بعد مهلة اللمسة
     * ثمّ حرّكها ببطء. النظرة سؤال واحد لكلّ قائمة.
     */
    private void beat() {
        if (!running) start(0);
        handler.postDelayed(this::beat, BEAT);
    }

    private static long now() { return SystemClock.uptimeMillis(); }

    private void start(long ms) {
        until = Math.max(until, now() + ms);
        if (running) return;
        running = true;
        tick();
    }

    private void tick() {
        long start = lastTick = now();
        boolean any = look();
        if (any) until = Math.max(until, now() + 2 * Flow.SETTLE_MS);
        cost = now() - start;
        // نصف الوقت على الأكثر: كلّ سؤال ينتظر خيط واجهة التطبيق.
        if (now() < until) handler.postDelayed(this::tick, Math.max(any || active() != null ? MOVING_TICK : TICK, cost));
        else running = false;
    }

    private boolean look() {
        boolean any = false, moving = active() != null;
        ticks++;
        for (Group g : groups.values()) {
            // قائمة واحدة تتحرّك عادةً: لها كلّ الأسئلة، والباقي نظرة بين حين وآخر.
            if (moving && !g.running && ticks % 6 != 0) continue;
            if (measure(g)) {
                any = true;
                seen++;
                active = g.flow;
                listener.moved();
                if (!g.running) { g.running = true; listener.changed(); }
            } else if (g.running && !g.flow.active(now())) {
                g.running = false;
                listener.changed();
            }
        }
        if (!any && !moving) any = discover();
        return any;
    }

    private boolean measure(Group g) {
        Flow f = g.flow;
        if (f.lost) return false;
        for (int tries = 0; tries < 3; tries++) {
            Label a = pick(g);
            if (a == null) break;
            long asked = now();
            Box at = ask(a);
            long got = now(), when = got - AGE - (got - asked) / 2;   // تطبيق مشغول يجيب متأخّرًا عن إطار سابق
            if (at == null || at.h() < 6 || at.w() < 6 || filled(at, f.area) || filled(a.spot, f.area)) { g.labels.remove(a); g.anchor = null; continue; }
            g.anchor = a;
            Box was = a.spot, e = f.area;
            float x = Flow.shift(was.l, was.r, at.l, at.r, e.l, e.r) + a.spotX, y = Flow.shift(was.t, was.b, at.t, at.b, e.t, e.b) + a.spotY;
            boolean moved = f.sample(when, x, y);
            if (BuildConfig.DEBUG && moved) android.util.Log.d("ScreenArFlow", "ask " + got + " " + y + " " + (got - asked) + " " + a.original);
            return moved;
        }
        if (f.active(now()) || g.running) {
            if (now() - f.lastSample() > LOST_MS) { f.lost = true; lostTimes++; g.running = false; listener.moved(); listener.changed(); }
            return false;
        }
        return false;
    }

    /** فقرة أطول من القائمة: حدودها المقصوصة ثابتة وهي تتحرّك، فلا تصلح مقياسًا. */
    private static boolean filled(Box b, Box area) { return b.t <= area.t + 1 && b.b >= area.b - 1; }

    /** أقرب سطر إلى وسط القائمة الآن؛ ونبقى على السابق ما دام بعيدًا عن الحافّة. */
    private Label pick(Group g) {
        float[] off = g.flow.at(now());
        Box e = g.flow.area;
        int midX = (e.l + e.r) / 2, midY = (e.t + e.b) / 2;
        Label best = null;
        double bestFar = Double.MAX_VALUE;
        for (Label l : g.labels) {
            double dx = ((l.spot.l + l.spot.r) / 2f + off[0] - l.spotX - midX) / Math.max(1, e.w());
            double dy = ((l.spot.t + l.spot.b) / 2f + off[1] - l.spotY - midY) / Math.max(1, e.h());
            double far = Math.max(Math.abs(dx), Math.abs(dy));
            if (l == g.anchor && far < 0.35) return l;
            if (far < bestFar) { bestFar = far; best = l; }
        }
        return bestFar < 0.5 ? best : null;
    }

    /** أين هو الآن؟ null إن زال أو صار لسطر آخر (القوائم تعيد استعمال صفوفها). */
    private Box ask(Label l) {
        AccessibilityNodeInfo n = (AccessibilityNodeInfo) l.node;
        try {
            if (!asker.run(() -> Asker.ask(n::refresh)) || n.getText() == null || !n.getText().toString().trim().equals(l.original)) return null;
        } catch (RuntimeException e) {
            return null;   // نافذته أُغلقت
        }
        Rect r = new Rect();
        n.getBoundsInScreen(r);
        return new Box(r.left, r.top, r.right, r.bottom);
    }

    /** سطران لا نعرف لهما قائمة تحرّكا معًا المقدار نفسه: أقرب عنصر يجمعهما هو القائمة، ما لم يكن فيه سطر واقف (فقاعات تسبح فوق صفحة). */
    private boolean discover() {
        int many = Math.min(LOOSE, loose.size());
        Label first = null;
        Box firstAt = null, area = null;
        List<Label> rest = new ArrayList<>();
        for (int i = 0; i < many; i++) {
            Label l = loose.get(loose.size() * i / many);
            Box at = ask(l);
            if (at == null) continue;
            if (!Flow.shifted(l.spot, at)) { rest.add(l); continue; }
            if (first == null) { first = l; firstAt = at; continue; }
            if (area != null || first.windowId != l.windowId || !alike(at.t - l.spot.t, firstAt.t - first.spot.t) || !alike(at.l - l.spot.l, firstAt.l - first.spot.l)) continue;
            area = common((AccessibilityNodeInfo) first.node, (AccessibilityNodeInfo) l.node);
            if (area == null || area.empty()) return false;
        }
        if (area == null) return false;
        for (Label l : rest) if (l.windowId == first.windowId && !l.ink.clip(area).empty()) return false;
        learned.add(first.windowId + "|" + area);
        Flow f = flow(first.windowId, area);
        float[] base = f.at(now());
        List<Label> all = new ArrayList<>(loose);
        for (Group g : groups.values()) all.addAll(g.labels);
        for (Label x : loose) if (x.windowId == f.window && f.inside(x.ink)) { x.baseX = x.spotX = base[0]; x.baseY = x.spotY = base[1]; x.flow = f; }
        f.sample(lastTick - TICK, base[0], base[1]);
        group(all);
        return look();
    }

    /** السؤالان متتابعان والقائمة تجري بينهما: الفرق بعض المسافة لا كلّها. */
    private static boolean alike(int a, int b) { return Math.abs(a - b) <= Math.max(8, Math.max(Math.abs(a), Math.abs(b)) / 2); }

    private static Box common(AccessibilityNodeInfo a, AccessibilityNodeInfo b) {
        List<AccessibilityNodeInfo> up = new ArrayList<>();
        try {
            for (AccessibilityNodeInfo p = a.getParent(); p != null && up.size() < 14; p = p.getParent()) up.add(p);
            int depth = 0;
            for (AccessibilityNodeInfo p = b.getParent(); p != null && depth++ < 14; p = p.getParent()) {
                if (!up.contains(p)) continue;
                Rect r = new Rect();
                p.getBoundsInScreen(r);
                return new Box(r.left, r.top, r.right, r.bottom);
            }
        } catch (RuntimeException e) {
            return null;   // نافذته أُغلقت
        }
        return null;
    }
}
