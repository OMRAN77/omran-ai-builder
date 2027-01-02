package com.omran.screenar;

import android.accessibilityservice.AccessibilityService;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Region;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Looper;
import android.os.Parcelable;
import android.os.SystemClock;
import android.util.Log;
import android.view.Display;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;

import com.omran.screenar.Shapes.Ink;
import com.omran.screenar.core.Asker;
import com.omran.screenar.core.Box;
import com.omran.screenar.core.ColorSampler;
import com.omran.screenar.core.Flow;
import com.omran.screenar.core.Glossary;
import com.omran.screenar.core.Ground;
import com.omran.screenar.core.Label;
import com.omran.screenar.core.LabelStore;
import com.omran.screenar.core.Opening;
import com.omran.screenar.core.Placement;
import com.omran.screenar.core.TextRules;
import com.omran.screenar.core.Veil;

import java.io.FileDescriptor;
import java.io.PrintWriter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * تقرأ نصوص الشاشة وترسم العربيّة فوق الإنجليزيّ والصينيّ منها.
 *
 * لماذا خدمة وصول لا «الظهور فوق التطبيقات»؟ (١) ذاك الإذن يرسم ولا يقرأ. (٢) منذ أندرويد 12 تُسقَط كلّ لمسة تمرّ عبر
 * طبقة TYPE_APPLICATION_OVERLAY معتمة — أزرار السيارة تحتها تموت. TYPE_ACCESSIBILITY_OVERLAY مستثناة من ذلك.
 */
public final class ScreenService extends AccessibilityService {
    private static final int MOVE_GAP = 90, SHOT_GAP = 360, INK_BUDGET = 150, DRAG_MAX = 5000, FULL_GAP = 1000, PAGE_INK = 450, MEMORY = 150, FAMILY_VOTES = 3, LOOK_MS = 4000, FULL_MOST = 3000, CLOSING_MS = 700, SMEAR_MS = 250, DRIFT_MS = 900, DRIFT = 30;
    private static final int MAX_NODES = 4000;
    private static final String SYSTEM_UI = "com.android.systemui";
    private static final java.util.regex.Pattern PEOPLE = java.util.regex.Pattern.compile("(?i)(phone(?!link)|dialer|contact|telecom|incall|btcall|sms|messag)");

    private final Handler main = new Handler(Looper.getMainLooper());
    private HandlerThread thread;
    private Handler work;
    private Book book;
    private OverlayView view;
    private final LabelStore store = new LabelStore();
    /** صفوف خرجت من حدود قائمتها: تبقى جاهزة، فالرجوع إليها لا يمرّ بالإنجليزيّة. */
    private final Map<Flow, List<Label>> memory = new HashMap<>();
    private List<Label> visible = new ArrayList<>();
    private final SharedPreferences.OnSharedPreferenceChangeListener prefsChanged = (p, k) -> wipe();

    // ── توقيت القراءة (خيط work وحده، إلّا المتطاير)
    private volatile long handUntil;
    private volatile boolean pageAsked;
    private Flow partial;
    private long stamp;
    /** whole: قراءة صفحة جديدة، لا يقطعها سحب: لو قُطعت ضاع خبرها وبقي ما حول القائمة إنجليزيًّا. */
    private boolean dropped, lastMoving, whole;
    private long fullMillis;
    private int seenThen;
    private volatile int touches, announced;
    private Watcher watcher;
    /** للشاشة: زمن القراءة على هذا الجهاز. */
    static volatile String speed = "";
    private long scanDue = Long.MAX_VALUE, lastScan, lastFull;
    private final Runnable scanTask = this::scan;
    /** إشعار رُسم فوق الصفحة ثمّ زال، أو مشهد تبدّل لونه: نوافذ لا تُلمس لا يُخبرنا أندرويد بها، فننظر بأنفسنا. */
    private final Runnable idle = new Runnable() {
        @Override public void run() {
            if (book.on() && !visible.isEmpty() && getSystemService(android.os.PowerManager.class).isInteractive()) { checked.clear(); request(0); }
            Handler w = work;
            if (w != null) w.postDelayed(this, LOOK_MS);
        }
    };
    private final Runnable settleSoon = () -> request(0), settleLate = this::deepScan;

    // ── ذاكرة الشكل
    private final Map<String, Ink> inks = lru(1500);
    private final Map<String, int[]> styles = lru(3000);
    /** كم سطرًا من العائلة اتّفق على لونها. */
    private final Map<String, Integer> votes = lru(1500);
    /** لقطات لم يظهر فيها نصّ في مكان السطر: مغطّى بشيء فوقه، فلا نرسم له ترجمة حتّى تتغيّر الشاشة. */
    private final Map<String, Integer> noText = lru(1500);
    /** ترجمات رُوجع لون ما حولها، وعدد مرّات تصحيح كلّ لون (سطران بمفتاح واحد على خلفيّتين لا يتنازعان أبدًا). */
    private final Set<String> checked = new HashSet<>();
    private final Map<String, int[]> fixes = lru(1500);
    /** خلفيّة كلّ سطر في مكانه بعينه: لون أو رقعة تدرّج. */
    private final Map<String, Ground> grounds = lru(3000);
    /** لقطة أُخذت قبل رسم سطورها: منها تُؤخذ خلفيّة المستطيل كلّه فيظهر بلا صندوق من أوّل رسم. */
    private Bitmap clean;
    private final Set<String> cleanFor = new HashSet<>();
    /** متى أُخذ لون كلّ سطر من حروفه، وما كذّبت الصورة لونه المحفوظ فلا يُرسم حتّى تُرى حروفه. */
    private final Map<String, Long> sampledAt = lru(1500);
    private final Set<String> doubt = new HashSet<>();

    // ── نوافذ تغطّي أكثر ممّا يقول أندرويد
    /** نافذة ظهرت فوق ترجمات: ما كان تحتها، وما حوله قبل ظهورها. gap: أندرويد يقول إنّ بعضه ظاهر منها. hides: null = لم تحكم الصورة بعد. */
    private static final class Cover { boolean gap; Box box; Region region; Set<Integer> above; final List<Label> below = new ArrayList<>(); final List<int[]> before = new ArrayList<>(); Boolean hides; long born, next; String name; }
    private final Map<Integer, Cover> covers = new HashMap<>();
    private Set<Integer> openWindows = new HashSet<>();
    /** ما كان معروضًا لحظة وصل خبر النوافذ: الإسقاط يسبق القراءة، فلا يُسأل عنه بعدها. */
    private List<Label> beforePage = new ArrayList<>();
    private long beforePageAt;
    /** أكبر صورة حيّة (كاميرا، فيديو) في النافذة التي نقرؤها. */
    private Box picture;
    /** نافذة التطبيق العاملة، والسابقة التي فوقها وهي تنغلق: لا تُقرأ حتّى تزول. */
    private int activeApp = -1, closing = -1;
    private long closingUntil;
    /** للشاشة: آخر نوافذ حُكم عليها. */
    static volatile String coverLog = "";
    private Shapes shapes;
    private Eyes eyes;
    private Flow last;
    private boolean pageInk, resting;
    private int front;
    private boolean frontOurs;
    private final List<Box> foreign = new ArrayList<>();
    private final Map<String, Sample> samples = new HashMap<>();
    private Map<String, Box> lastBoxes = new HashMap<>();
    private final Map<String, Boolean> inScope = new HashMap<>();
    private final Opening opening = new Opening();
    /** نصوص تنتظر لونها منذ متى. ما لا يقف أبدًا (فقاعات تسبح) يُؤخذ لونه وهو يتحرّك. */
    private final Map<String, Long> waits = new HashMap<>();
    private long stillAt;
    private final List<Page> pages = new ArrayList<>();
    private boolean shooting;
    /** النافذة التي نقرؤها الآن تحت نافذة تطبيق أخرى (حوار يعتّم ما خلفه). */
    private boolean under;
    private long publishedAt, lastShot, scanMillis, maxScanMillis;
    private int night, unread, unmeasured, colorless, hidden, misfit, blind;
    private long inkLeft, inkAsked;
    private int slip;
    /** أطول مدّة بقي فيها سطر بعيدًا عن نصّه بعد أن وقفت القائمة: هذا ما تراه العين، لا خطأ لحظة الوقوف. */
    private long late;
    private final Map<String, Integer> inkTries = lru(1500);
    /** بداية آخر قراءة اكتملت — لحارس الترجمة العالقة. */
    private volatile long scannedAt;
    private final Asker asker = new Asker("screen-ask", 900, 6000);
    private volatile boolean deepPending;
    /** كم مرّة أُخفي المعروض من خيط الواجهة (يكتبه وحده)، وكم منها علمت به آخر لوحة رُسمت. */
    private volatile int hides;
    private int drawnAt;
    private List<Label> drawn = new ArrayList<>();
    private long moveMillis;
    private volatile List<String> missing = new ArrayList<>();

    private static final class Sample { Box box; int[] style; }

    /** عنصر يمنع اللمس عمّا تحته (صفحة أو قائمة) وفيه نصوص: أرقام نصوصه في solid. */
    private static final class Page { int window, from, to; Box box; }

    /** نصّ أجنبيّ عُثر عليه في هذه القراءة. */
    private static final class Found {
        int window; String pkg, text, style, open, family; AccessibilityNodeInfo at; Flow list; long time; int order; Box node, parent, ink, seen; int lines; float size;
    }

    @Override protected void onServiceConnected() {
        book = Book.get(this);
        night = nightOf(getResources().getConfiguration());
        thread = new HandlerThread("screen-reader");
        thread.start();
        work = new Handler(thread.getLooper());
        shapes = new Shapes(this, work, SYSTEM_UI, inks, styles, grounds);
        eyes = new Eyes(book, work, () -> request(0));
        work.postDelayed(idle, LOOK_MS);
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH
                        | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
                        | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
                PixelFormat.TRANSLUCENT);
        p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
        p.setFitInsetsTypes(0);
        p.setTitle("ScreenAr");
        p.windowAnimations = 0;
        watcher = new Watcher(new Watcher.Listener() {
            @Override public void moved() { OverlayView v = view; if (v != null) v.postInvalidateOnAnimation(); }
            @Override public void changed() { request(0); }
        });
        view = new OverlayView(this);
        view.onTouch = () -> { touches++; watcher.touched(); handUntil = now() + DRAG_MAX; Handler w = work; if (w != null) w.post(() -> { eyes.touched(now()); request(700); }); };
        getSystemService(WindowManager.class).addView(view, p);
        book.onNew = () -> request(40);
        book.prefs.registerOnSharedPreferenceChangeListener(prefsChanged);
        book.download(false);
        request(0);
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) {
        if (work == null || !book.on()) return;
        watcher.glance();
        int type = e.getEventType();
        if (type == AccessibilityEvent.TYPE_VIEW_SCROLLED) {
            announced++;
            watcher.announced();
            request(30);
        } else {
            boolean page = type == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED || type == AccessibilityEvent.TYPE_WINDOWS_CHANGED;
            if (page) {
                pageAsked = true;
                // ما أُغلقت نافذته يزول الآن، لا بعد أن يأتي دور القراءة.
                work.postAtFrontOfQueue(() -> { if (book.on()) { leaving(); prune(); } });
            }
            request(page ? 0 : 30);
            if (page) {
                // جهاز مزدحم والقراءة تأخّرت: تُخفى ترجمة الصفحة السابقة ولا تبقى فوق الجديدة.
                long at = SystemClock.uptimeMillis();
                main.postDelayed(() -> {
                    Handler w = work;
                    if (view == null || w == null || scannedAt >= at) return;
                    view.show(new ArrayList<>());
                    hides++;
                    w.post(() -> {
                        boolean late = scannedAt < at;
                        if (late && store.clear(now())) memory.clear();
                        // إن انتهت القراءة بين الإخفاء وهذا السطر رجع ما قرأته الآن، لا مع القراءة التالية.
                        publish();
                        if (late) { pageAsked = true; request(0); }
                    });
                }, LabelStore.LOST_MS);
            }
        }
        // قراءتان مؤكَّدتان بعد أن تهدأ الشاشة: نصّ يصل متأخّرًا أو بعد حركة لا يبقى إنجليزيًّا.
        work.removeCallbacks(settleSoon);
        work.postDelayed(settleSoon, 300);
        // شاشة لا تهدأ أبدًا تُراجَع أيضًا: الموعد لا يتأجّل مع كلّ حدث.
        if (!deepPending) { deepPending = true; work.postDelayed(settleLate, 1500); }
    }

    @Override public void onInterrupt() { /* لا صوت ولا اهتزاز نوقفه */ }

    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        int n = nightOf(c);
        if (work == null) return;
        work.post(() -> { night = n; inks.clear(); samples.clear(); styles.clear(); votes.clear(); fixes.clear(); grounds.clear(); eyes.reset(); shapes.forget(); });
        wipe();
    }

    @Override public boolean onUnbind(android.content.Intent i) { stop(); return super.onUnbind(i); }
    @Override public void onDestroy() { stop(); super.onDestroy(); }

    private void stop() {
        if (view == null) return;
        book.onNew = () -> {};
        book.prefs.unregisterOnSharedPreferenceChangeListener(prefsChanged);
        getSystemService(WindowManager.class).removeViewImmediate(view);
        view = null;
        work.removeCallbacksAndMessages(null);
        thread.quitSafely();
        watcher.stop();
        asker.stop();
        eyes.stop();
        work = null;
    }

    private void wipe() {
        Handler w = work;
        if (w == null) return;
        w.post(() -> {
            if (store.clear(now())) { memory.clear(); watcher.follow(store.shown()); publish(); }
            samples.clear();
            eyes.reset();
            publish();
            if (book.on()) request(0);
        });
    }

    private static int nightOf(Configuration c) { return c.uiMode & Configuration.UI_MODE_NIGHT_MASK; }
    private static long now() { return SystemClock.uptimeMillis(); }

    // ── متى نقرأ
    /** أقرب موعد يفوز، ولا تُلغى قراءة بأخرى أبعد: سيل الأحداث لا يؤجّل القراءة إلى ما لا نهاية. */
    private void request(long delay) {
        Handler w = work;
        if (w == null) return;
        w.post(() -> {
            // شاشة يتغيّر فيها رقم كلّ لحظة لا تأكل المعالج: القراءة ربع الوقت على الأكثر.
            // إلّا سطرًا ينتظر قياسه أو لونه: يبقى إنجليزيًّا حتّى يأتي دوره، فلا نؤخّره.
            long gap = LabelStore.gap(watcher.active() != null, unmeasured + colorless + opening.held > 0, scanMillis);
            if (pageAsked) gap = Math.min(gap, 60);   // صفحة جديدة لا تنتظر راحة القراءة السابقة
            long due = Math.max(now() + delay, lastScan + gap);
            if (due >= scanDue) return;
            w.removeCallbacks(scanTask);
            scanDue = due;
            w.postAtTime(scanTask, due);
        });
    }

    /** آخر القراءات (نوعها، وما وُجد فيها، وزمنها) — للتشخيص. */
    private final java.util.ArrayDeque<String> trace = new java.util.ArrayDeque<>();
    private void trace(String s) {
        synchronized (trace) { if (trace.size() > 11) trace.removeFirst(); trace.addLast(now() % 100_000 + " " + s); }
    }

    private void deepScan() {
        deepPending = false;
        noText.clear();
        checked.clear();
        inkTries.replaceAll((k, v) -> Math.min(v, 9));   // ثلاث محاولات أخرى لما كان مخفيًّا
        // تطبيقات لا تُعلن تغيّر نصوصها: نقرأها من المصدر لا من ذاكرة النظام.
        if (Build.VERSION.SDK_INT >= 33) clearCache();
        request(0);
    }

    // ── القراءة
    /** قائمة تتحرّك: تُقرأ وحدها (صفوف تدخل)، والباقي حين تقف. صفحة جديدة أو شريط لا يقف أبدًا: الشاشة كلّها. */
    private Flow alone() {
        Flow f = watcher.active();
        if (f == null || f.lost || pageAsked || f.node == null) return null;
        // سحب بعد سحب لا يحجب ما حول القائمة (عنوان الصفحة) إلى الأبد.
        // وتطبيق بطيء قراءته الكاملة أطول من السحبة نفسها: تقف القائمة ولا أحد يراجع مكان صفوفها، فتُؤجَّل.
        return now() - lastFull < (now() >= handUntil ? FULL_GAP : fullMillis < SMEAR_MS ? FULL_MOST : 3 * FULL_MOST) ? f : null;
    }

    private void scan() {
        scanDue = Long.MAX_VALUE;
        if (!book.on()) return;
        long start = stamp = now();
        dropped = false;
        partial = alone();
        Flow moving = watcher.active();
        boolean page = pageAsked;
        whole = page;
        if (page) checked.clear();
        // وقفت للتوّ: تُقرأ وحدها أوّلًا لأنّها أسرع، فيُصحَّح مكان ما دخل أثناء الحركة حالًا ثمّ تُقرأ الشاشة كلّها.
        resting = partial == null && !page && last != null && !last.lost && !last.active(now()) && last.node != null;
        if (resting) partial = last;
        last = partial != null && !resting ? partial : null;
        if (partial == null) pageAsked = false;
        if (page) { leaving(); prune(); }
        // قائمة لا تبلّغ عن حركتها يبقى موضعها القديم في ذاكرة أندرويد: نمسحها ما دام المراقب رأى حركة منذ آخر قراءة.
        int seen = watcher.seen;
        if ((watcher.active() != null || lastMoving || opening.held > 0 || seen != seenThen) && Build.VERSION.SDK_INT >= 33) clearCache();
        seenThen = seen;
        lastMoving = partial != null && !resting;
        unmeasured = 0;
        solid.clear();
        pages.clear();
        ends.clear();
        // صفحة جديدة: تظهر ترجمتها معًا لا سطرًا سطرًا. لكنّ القديم يزول أوّلًا: قراءة بلا قياس تكفي لمعرفة ما غاب.
        boolean sweep = page && !store.shown().isEmpty();
        inkLeft = sweep ? 0 : page || pageInk ? PAGE_INK : INK_BUDGET;
        inkAsked = sweep ? 1 : 0;
        pageInk = sweep;
        List<Found> found = new ArrayList<>();
        List<Box> texts = new ArrayList<>(), leaves = new ArrayList<>();
        boolean readable;
        try {
            readable = asker.run(() -> partial != null ? readList(partial, found, texts, leaves) : readWindows(found, texts, leaves));
        } catch (Asker.Late e) {
            // المعروض يبقى، والسؤال يُعاد حالًا. والصفحة الجديدة تبقى مطلوبة كاملة.
            trace("late " + (now() - start) + "ms");
            if (page || partial != null) pageAsked = true;
            request(0);
            return;
        } catch (RuntimeException e) {
            // نافذة اختفت وسط القراءة.
            Log.w(Book.TAG, "read: " + e);
            readable = false;
        }
        trace((page ? "page" : resting ? "rest" : partial != null ? "list" : "full") + (dropped ? " dropped" : readable ? " " + found.size() + "/" + solid.size() : " unread") + (watcher.active() != null ? " moving" : "") + " " + (now() - start) + "ms");
        long readMs = now() - start;
        if (dropped) { request(0); return; }   // بدأ السحب وسط القراءة: القائمة وحدها أوّلًا
        if (partial == null) { lastFull = now(); fullMillis = readMs; }
        if (!readable) {
            unread++;
            if (partial == null && store.unreadable(now())) { memory.clear(); publish(); }
            if (partial != null) pageAsked = true;
            if (store.holding || partial != null) request(60);
        } else {
            List<Label> fresh = new ArrayList<>();
            boolean rtl = getResources().getConfiguration().getLayoutDirection() == android.view.View.LAYOUT_DIRECTION_RTL;
            dropCovered(found);
            List<Found> noStyle = new ArrayList<>();
            List<String> left = new ArrayList<>();
            Map<String, Box> boxes = new HashMap<>();
            hidden = 0;
            // «Close» بين «Closer» و«Farther» مسافة لا زرّ إغلاق.
            boolean range = false;
            for (Found f : found) range |= f.text.equalsIgnoreCase("Closer") || f.text.equalsIgnoreCase("Farther");
            for (Found f : found) {
                List<Box> around = new ArrayList<>(leaves);
                for (Found o : found) if (o != f && o.window == f.window && button(o) && !o.node.hits(f.node)) around.add(o.node);
                boolean people = PEOPLE.matcher(f.pkg).find();
                String ar = people ? book.plain(f.text) : book.translate(meaning(f, range), !SYSTEM_UI.equals(f.pkg));
                if (ar == null || ar.equals(f.text)) { if (!people && !book.keeps(f.text)) left.add(f.text); continue; }
                boxes.put(f.window + "|" + f.style + "|" + f.ink.t / 8, f.ink);
                String spot = where(f.style, f.ink);
                Ground g = doubt.contains(f.style) ? null : grounds.get(spot);
                if (g == null && !doubt.contains(f.style) && (g = shapes.ground(spot)) != null) grounds.put(spot, g);
                int[] style = g != null ? new int[]{g.background, g.color} : style(f);
                if (style == null) { if (noText.getOrDefault(f.style, 0) < 6) noStyle.add(f); else hidden++; continue; }
                int anchor = Placement.anchor(f.ink, f.node, f.parent, rtl);
                Box room = Placement.room(f.ink, f.node, f.parent, anchor, around);
                Label l = new Label(f.window, f.text, ar, f.ink, room, anchor, f.lines, f.size, style[0], style[1]);
                l.style = f.style; l.ground = g;
                l.node = f.at; l.spot = f.node; l.flow = f.list;
                if (f.list != null) { float[] p = f.list.at(f.time); l.baseX = l.spotX = p[0]; l.baseY = l.spotY = p[1]; }
                if (f.seen.h() < f.ink.h() - 2) l.clip = f.seen;
                fresh.add(l);
            }
            Flow went = null;
            if (readMs > SMEAR_MS) {
                went = watcher.active() != null ? watcher.active() : moving;
                // سحبة بدأت ووقفت كلّها داخل القراءة نفسها، أو تحرّكت الآن والمراقب ينتظر جوابه.
                if (went == null) for (Label l : store.shown()) if (l.flow != null && l.flow.still(now()) < readMs) { went = l.flow; break; }
                if (went == null) went = slid(found);
            }
            boolean slid = went != null;
            // كلّ سطر إلى حيث هو الآن، المعروض والمقروء معًا، ثمّ تُقارن.
            Map<Flow, float[]> where = new HashMap<>();
            // قراءة بطيئة تحرّكت قائمتها وسطها، ولو بدأت وهي واقفة: كلّ صفّ قُرئ في لحظة أخرى، فلا يُؤخذ منها إلّا ما تؤكّده صفوف نعرف مكانها.
            boolean smeared = partial != null && slid;
            if (partial != null && (!resting || smeared)) {
                if (!LabelStore.steady(fresh, store.shown(), partial) && smeared) fresh.clear();
                if (smeared) { unmeasured++; request(0); }
            } else if (partial == null && moving != null) {
                List<Label> rows = new ArrayList<>();
                for (Label l : fresh) if (l.flow == moving) rows.add(l);
                fresh.removeAll(rows);
                LabelStore.steady(rows, store.shown(), moving);
                fresh.addAll(rows);
            }
            store.replace(place(store.shown(), where));
            int read = fresh.size();
            fresh = place(fresh, where);
            unmeasured += read - fresh.size();   // ضاع أثر قائمتها وسط القراءة: تُقرأ من جديد حالًا
            // صفحة كاملة قُرئت ببطء وإصبع يسحب قائمتها: كلّ صفّ قُرئ في لحظة أخرى. يبقى منها ما كان، وتُقرأ وحدها بعد هذا فورًا.
            Flow drag = partial != null ? null : went;
            if (drag != null) {
                fresh.removeIf(l -> l.flow == drag);
                for (Label l : store.shown()) if (l.flow == drag) fresh.add(l);
                unmeasured++;   // لا راحة قبل التالية
                request(0);
            }
            if (partial == null) fresh = opening.ready(fresh, store.shown(), page, now());
            if (partial != null) {
                List<Label> back = memory.remove(partial);
                if (back != null) { List<Label> all = new ArrayList<>(store.shown()); all.addAll(place(back, where)); store.replace(all); }
                if (resting && !smeared) { store.settle(fresh, partial, texts, now()); slip = Math.max(slip, store.slip); if (store.slip > 15) late = Math.max(late, partial.still(now())); }
                else store.moving(fresh, partial, now());
            } else {
                missing = left;
                remember(fresh, where);
                store.update(fresh, texts, now());
                // ظهرت والشاشة بلا ترجمات (أُخفيت للحظة)، ثمّ رجعت ترجمات ما تحتها: تُحسب عليها الآن قبل أن تُرى صورتها خلفيّةً لها.
                for (Cover c : covers.values()) if (c.below.isEmpty() && now() - c.born < 5000) { long born = c.born; fill(c, store.shown()); if (c.below.isEmpty()) c.born = born; }
            }
            if (partial == null) eyes.page(front, keys(found, front), frontOurs, now());
            eyes.moving(partial != null ? partial : watcher.active());
            publish();
            if (partial == null) {
                watcher.follow(store.shown());
                List<Label> unchecked = new ArrayList<>();
                Flow on = watcher.active();
                if (on == null) stillAt = now();
                // شيء يسبح على الشاشة ولا يقف: لا يُحرم الباقي ألوانه بسببه.
                boolean still = on == null || now() - stillAt > DRIFT_MS;
                if (still) for (Label l : visible) if (l.clip == null && (on == null || l.flow != on) && !checked.contains(mark(l))) unchecked.add(l);
                Set<String> open = new HashSet<>();
                for (Found f : noStyle) { open.add(f.style); waits.putIfAbsent(f.style, now()); }
                waits.keySet().retainAll(open);
                scannedAt = start;
                // ما يراه المالك ولا يقوله أندرويد يُقرأ من الصورة، بعد أن يُرسم كلّ ما نعرفه.
                boolean calm = on == null && opening.held == 0 && (noStyle.isEmpty() && unmeasured == 0 || eyes.waited(now()));
                long look = eyes.wants(calm, now());
                long judge = covers.isEmpty() ? Long.MAX_VALUE : nextJudge();
                if (still && (!noStyle.isEmpty() || !unchecked.isEmpty() || look == 0 || judge <= now())) shoot(noStyle, unchecked, kept(found), calm);
                else if (look > 0 && look < Long.MAX_VALUE) request(look);
                if (judge > now() && judge < Long.MAX_VALUE) request(judge - now());
                lastBoxes = boxes;
                colorless = noStyle.size();
                if (unmeasured > 0) request(0);
                if (store.holding) request(LabelStore.GRACE_MS / 2);
                if (opening.held > 0) request(Opening.STILL_MS);
            } else {
                watcher.follow(store.shown());
                request(resting ? 0 : MOVE_GAP);
            }
        }
        lastScan = now();
        scanMillis = lastScan - start;
        if (partial != null) moveMillis = scanMillis; else maxScanMillis = Math.max(maxScanMillis, scanMillis);
        speed = scanMillis + " م.ث، الأطول " + maxScanMillis + "، السحب " + moveMillis + " · لمس " + touches + " · تمرير " + announced + " · رصد " + watcher.seen + " (" + watcher.cost + ") · ضاع " + watcher.lostTimes + " · بلا جواب " + asker.late + "/" + watcher.asker.late;
    }

    private static List<Label> place(List<Label> labels, Map<Flow, float[]> where) {
        List<Label> out = new ArrayList<>(labels.size());
        for (Label l : labels) {
            if (l.flow == null) { out.add(l); continue; }
            if (l.flow.lost) continue;   // لا نعرف أين صار: المقروء الآن يحلّ محلّه
            out.add(l.now(where.computeIfAbsent(l.flow, f -> f.at(now()))));
        }
        return out;
    }

    /** ما خرج من حدود قائمته يُحفظ، وما دخل يُترك للقراءة، وقائمة تبدّل محتواها يُنسى محفوظها. */
    private void remember(List<Label> fresh, Map<Flow, float[]> where) {
        Map<Flow, int[]> same = new HashMap<>();
        for (Label f : fresh) {
            if (f.flow == null) continue;
            int[] n = same.computeIfAbsent(f.flow, k -> new int[2]);
            n[1]++;
            for (Label o : store.shown()) if (o.flow == f.flow && o.original.equals(f.original) && o.ink.distance(f.ink) < 90) { n[0]++; break; }
        }
        memory.keySet().removeIf(f -> f.lost || !same.containsKey(f) || same.get(f)[0] * 2 < same.get(f)[1]);
        List<Label> here = new ArrayList<>();
        for (Label l : store.shown()) {
            int[] n = l.flow == null ? null : same.get(l.flow);
            if (n == null || l.flow.inside(l.ink) || n[0] * 2 < n[1]) { here.add(l); continue; }
            List<Label> m = memory.computeIfAbsent(l.flow, k -> new ArrayList<>());
            m.removeIf(o -> o.now(where.get(l.flow)).ink.hits(l.ink));
            m.add(l);
            if (m.size() > MEMORY) m.remove(0);
        }
        store.replace(here);
        for (Map.Entry<Flow, List<Label>> e : memory.entrySet()) {
            float[] p = where.computeIfAbsent(e.getKey(), f -> f.at(now()));
            e.getValue().removeIf(l -> e.getKey().inside(l.now(p).ink));
        }
    }

    private void publish() {
        List<Label> l = new ArrayList<>(store.shown());
        List<Label> news = new ArrayList<>();
        for (Label x : l) if (x.drawn == null) { OverlayView.prepare(x); news.add(x); }
        for (Label x : news) for (Label y : l) {
            if (y != x && y.windowId == x.windowId && x.painted.hits(y.painted) && Placement.share(x, y)) { OverlayView.prepare(x); OverlayView.prepare(y); }
        }
        visible = l;
        firstGrounds(news);
        List<Label> all = new ArrayList<>(l);
        all.addAll(eyes.labels(l));
        for (List<Label> m : memory.values()) all.addAll(m);
        if (all.equals(drawn) && drawnAt == hides) return;
        drawn = all;
        drawnAt = hides;
        publishedAt = now();
        main.post(() -> { if (view != null) view.show(all); });
    }

    /** السطر يُرسم أوّل مرّة على خلفيّته هو لا على لون واحد: اللقطة التي أُخذ منها لونه ما زالت عندنا وليس فيها شيء منّا. */
    private void firstGrounds(List<Label> news) {
        if (clean == null) return;
        for (Label x : news) {
            if (x.ground != null || x.flow != null && x.flow.active(now()) || !cleanFor.contains(x.style)) continue;
            Ground g = Ground.of(edges(clean, x.painted, visible), x.color, x.background, x.painted.w(), x.painted.h());
            if (g == null || g.color != x.color) continue;
            x.ground = g;
            grounds.put(where(x.style, x.ink), g);
            shapes.changed();
        }
        clean.recycle();
        clean = null;
        cleanFor.clear();
    }

    static int[] edges(Bitmap b, Box p) { return edges(b, p, new ArrayList<>()); }

    /** @param ours ترجماتنا المرسومة في اللقطة: لا تُحسب من الخلفيّة. */
    static int[] edges(Bitmap b, Box p, List<Label> ours) {
        Box all = new Box(p.l - Ground.MARGIN, p.t - Ground.MARGIN, p.r + Ground.MARGIN, p.b + Ground.MARGIN).clip(new Box(0, 0, b.getWidth(), b.getHeight()));
        if (all.empty()) return new int[Ground.EDGES];
        int[] px = pixels(b, all.l, all.t, all.r, all.b);
        for (Label o : ours) if (o.painted != null && o.painted != p && o.painted.hits(all)) Ground.blank(px, all.w(), all.h(), o.painted.move(-all.l, -all.t));
        return Ground.edges(px, all.w(), all.h(), p.move(-all.l, -all.t));
    }

    /** الكلمة نفسها بمعنيين: «Close» بين «Closer» و«Farther» مسافة، و«Manual» في قائمة التطبيقات كتاب لا وضع. */
    private static String meaning(Found f, boolean range) {
        if (range && f.text.equalsIgnoreCase("Close")) return "Close (distance)";
        return f.text.equalsIgnoreCase("Manual") && f.pkg.contains("launcher") ? "Manual (app)" : f.text;
    }

    private static String where(String style, Box ink) { return style + "@" + ink; }

    /** نصوص نافذة التطبيق وحدها: شريط سفليّ ثابت في كلّ الصفحات كان يجعل الصفحة الجديدة «هي نفسها» فتتأخّر قراءة صورتها. */
    private static Set<String> keys(List<Found> found, int window) {
        Set<String> k = new HashSet<>();
        for (Found f : found) if (f.window == window) k.add(Glossary.key(f.text));
        return k;
    }

    /** أوّل صفّ قُرئ وآخره: أما زالا حيث قُرئا؟ @return القائمة التي تحرّكت. */
    private Flow slid(List<Found> found) {
        Found first = null, last = null;
        for (Found f : found) if (f.list != null) { if (first == null) first = f; last = f; }
        for (Found f : new Found[]{first, last}) {
            if (f == null) continue;
            Rect r = new Rect();
            try {
                if (!asker.run(() -> Asker.ask(f.at::refresh))) return f.list;
            } catch (RuntimeException e) {
                return f.list;   // لا جواب الآن: لا دليل على مكانه
            }
            f.at.getBoundsInScreen(r);
            if (Flow.shifted(f.node, box(r))) return f.list;
        }
        return null;
    }

    /** ما قُرئ ولن يُترجم (اسم تطبيق، أو ينتظر المترجم)، ونوافذ تطبيقات خارج اختيار المالك: القراءة البصريّة تتركها. */
    private List<Box> kept(List<Found> found) {
        List<Box> out = new ArrayList<>(foreign);
        for (Found f : found) if (book.known(f.text) == null || PEOPLE.matcher(f.pkg).find()) out.add(f.seen);
        return out;
    }

    /** خبر صفحة: أوّل ما يُفعل إسقاط ما أُغلقت نافذته أو غُطّيت. قائمة النوافذ جاهزة، أمّا قراءة النصوص فتأخذ وقتًا. */
    private void prune() {
        if (store.shown().isEmpty()) return;
        if (now() - beforePageAt > 1500) { beforePage = new ArrayList<>(store.shown()); beforePageAt = now(); }
        Map<Integer, Region> free = new HashMap<>();
        Region covered = new Region();
        try {
            for (AccessibilityWindowInfo w : getWindows()) {
                if (w.getType() == AccessibilityWindowInfo.TYPE_ACCESSIBILITY_OVERLAY) continue;
                if (w.getId() == closing && now() < closingUntil) continue;
                Region region = region(w);
                free.put(w.getId(), new Region(covered));
                if (!bar(w, region)) covered.op(region, Region.Op.UNION);
                Cover c = covers.get(w.getId());
                if (c != null && c.gap && Boolean.TRUE.equals(c.hides)) covered.op(rect(c.box), Region.Op.UNION);
            }
        } catch (RuntimeException e) {
            return;   // النوافذ تتبدّل الآن: القراءة التالية تحكم
        }
        if (free.isEmpty()) return;
        List<Label> stay = new ArrayList<>();
        for (Label l : store.shown()) {
            Region c = free.get(l.windowId);
            if (c != null && !c.contains((l.ink.l + l.ink.r) / 2, (l.ink.t + l.ink.b) / 2)) stay.add(l);
        }
        if (stay.size() == store.shown().size()) return;
        store.replace(stay);
        memory.clear();
        eyes.reset();
        publish();
    }

    private static Rect rect(Box b) { return new Rect(b.l, b.t, b.r, b.b); }

    /** شريط الحالة فوق الصفحة شفّاف: تبويباتها تظهر بين أيقوناته، فلا يغطّي إلّا ما تحت الأيقونات نفسها. */
    private boolean bar(AccessibilityWindowInfo w, Region region) {
        Rect r = region.getBounds();
        return w.getType() == AccessibilityWindowInfo.TYPE_SYSTEM && !r.isEmpty() && r.top <= 0 && r.height() * 8 < getResources().getDisplayMetrics().heightPixels;
    }

    /** صفحة رجع المالك منها تبقى فوق الجديدة حتّى تنتهي حركة إغلاقها، وترجمتها معها: من خبر انتقال العمل إلى التي تحتها تُعدّ مغلقة. */
    private void leaving() {
        try {
            int active = -1;
            for (AccessibilityWindowInfo w : getWindows()) if (w.getType() == AccessibilityWindowInfo.TYPE_APPLICATION && w.isActive()) active = w.getId();
            if (active < 0 || active == activeApp) return;
            int was = activeApp;
            activeApp = active;
            android.util.DisplayMetrics m = getResources().getDisplayMetrics();
            for (AccessibilityWindowInfo w : getWindows()) {
                if (w.getId() == active) return;
                if (w.getId() != was) continue;
                Rect r = region(w).getBounds();
                if (r.width() * 10 < m.widthPixels * 9 || r.height() * 10 < m.heightPixels * 7) return;   // بطاقة الخريطة بجانب الرئيسيّة تبقى والعمل لجارتها
                closing = was;
                closingUntil = now() + CLOSING_MS;
                work.postDelayed(() -> { pageAsked = true; request(0); }, CLOSING_MS);
                return;
            }
        } catch (RuntimeException e) {
            Log.w(Book.TAG, "leaving: " + e);   // النوافذ تتبدّل الآن: القراءة التالية تحكم
        }
    }

    /** نافذة جديدة إطارها أوسع من مكان لمسها وتحتها ترجمات: تُسجَّل لتحكم الصورة. كاميرا فيها صورة حيّة تُعدّ مغطّية من الآن. */
    private Cover cover(AccessibilityWindowInfo w, String pkg, Box root, Region region, Set<Integer> above) {
        Cover c = covers.get(w.getId());
        if (c != null) {
            c.region = region;
            // أوّل ما تظهر يقول أندرويد إنّها تغطّي كلّ شيء، ثمّ يصل خبر ما يُلمس منها.
            if (!c.gap && gap(c, region)) { c.gap = true; c.next = now() + 300; if (c.hides != null) c.next += 500; }
            return c;
        }
        if (openWindows.isEmpty() || openWindows.contains(w.getId()) || w.getType() == AccessibilityWindowInfo.TYPE_INPUT_METHOD) return null;
        c = new Cover();
        c.box = root; c.name = pkg; c.region = region; c.above = new HashSet<>(above);
        fill(c, now() - beforePageAt < 1500 ? beforePage : store.shown());
        if (picture != null && picture.w() * (long) picture.h() * 10 > root.w() * (long) root.h() * 6) { c.hides = true; c.next = c.born + 800; }
        covers.put(w.getId(), c);
        return c;
    }

    /** ما تحتها من ترجمات وكيف كان حوله. سطر لم تره لقطة بعد: المتوقّع حوله لون خلفيّته. */
    private void fill(Cover c, List<Label> shown) {
        c.born = now(); c.next = c.born + 300;
        for (Label l : shown) {
            int x = (l.ink.l + l.ink.r) / 2, y = (l.ink.t + l.ink.b) / 2;
            if (c.above.contains(l.windowId) || x < c.box.l || x >= c.box.r || y < c.box.t || y >= c.box.b) continue;
            c.below.add(l);
            c.before.add(l.around != null ? l.around : Ground.flat(l.background));
        }
        c.gap = gap(c, c.region);
    }

    private static boolean gap(Cover c, Region region) {
        for (Label l : c.below) if (!region.contains((l.ink.l + l.ink.r) / 2, (l.ink.t + l.ink.b) / 2)) return true;
        return false;
    }

    private long nextJudge() {
        long next = Long.MAX_VALUE;
        for (Cover c : covers.values()) if (c.gap) next = Math.min(next, c.next);
        return next;
    }

    /** الصورة تحكم على النوافذ المسجّلة. يُعاد السؤال: نافذة تظهر بالتدريج، وكاميرا تفتح سوداء ثمّ تضيء، وشفّافة ظُلمت. */
    private void judge(Bitmap soft) {
        for (Cover c : covers.values()) {
            if (!c.gap || now() < c.next) continue;
            List<int[]> then = new ArrayList<>();
            for (Label l : c.below) then.add(edges(soft, l.painted, visible));
            boolean was = Boolean.TRUE.equals(c.hides), hides = Veil.hides(c.before, then);
            if (c.hides == null || was != hides) coverLog = "\n" + c.name + " " + c.box + (hides ? " تغطّي " : " شفّافة فوق ") + c.below.size() + " بعد " + (now() - c.born) + coverLog.substring(0, Math.min(coverLog.length(), 400));
            c.hides = hides;
            c.next = hides ? now() + LOOK_MS : now() - c.born < 4000 ? now() + 600 : Long.MAX_VALUE;
            if (was != hides) pageAsked = true;
        }
        prune();
    }

    private static Region region(AccessibilityWindowInfo w) {
        Region region = new Region();
        if (Build.VERSION.SDK_INT >= 33) w.getRegionInScreen(region);
        else { Rect r = new Rect(); w.getBoundsInScreen(r); region.set(r); }
        return region;
    }

    /** القائمة المتحرّكة وحدها. */
    private boolean readList(Flow f, List<Found> found, List<Box> texts, List<Box> leaves) {
        AccessibilityNodeInfo n = (AccessibilityNodeInfo) f.node;
        if (!Asker.ask(n::refresh)) return false;
        stamp = now();
        under = f.under;
        walk(n, null, new Box[]{f.area}, f.window, f.pkg, new Region(), found, texts, leaves, new int[]{MAX_NODES}, 0);
        return true;
    }

    private boolean readWindows(List<Found> found, List<Box> texts, List<Box> leaves) {
        List<AccessibilityWindowInfo> windows = getWindows();   // الأعلى أوّلًا
        if (windows.isEmpty()) return false;
        boolean any = false;
        Region covered = new Region();
        above.clear();
        int[] budget = {MAX_NODES};
        under = false;
        front = -1;
        foreign.clear();
        Set<Integer> open = new HashSet<>(), met = new HashSet<>();
        for (AccessibilityWindowInfo w : windows) {
            if (w.getType() == AccessibilityWindowInfo.TYPE_ACCESSIBILITY_OVERLAY) continue;
            open.add(w.getId());
            if (w.getId() == closing && now() < closingUntil) continue;
            Region region = region(w);
            Cover cover = null;
            boolean bar = false;
            if (w.getType() != AccessibilityWindowInfo.TYPE_INPUT_METHOD) {
                AccessibilityNodeInfo root = Asker.ask(() -> Build.VERSION.SDK_INT >= 33
                        ? w.getRoot(AccessibilityNodeInfo.FLAG_PREFETCH_DESCENDANTS_HYBRID) : w.getRoot());
                if (root == null) {
                    // النافذة الأماميّة وحدها تجعل القراءة ناقصة؛ غيرها قد لا يُقرأ أبدًا.
                    if (w.isActive()) return false;
                } else {
                    any = true;
                    String pkg = String.valueOf(root.getPackageName());
                    boolean ours = inScope(pkg);
                    if (w.getType() == AccessibilityWindowInfo.TYPE_APPLICATION && front < 0) { front = w.getId(); frontOurs = ours; }
                    if (!ours && !region.isEmpty()) foreign.add(box(region.getBounds()));
                    Rect r = new Rect();
                    root.getBoundsInScreen(r);
                    picture = null;
                    if (ours) {
                        int from = leaves.size();
                        walk(root, null, new Box[]{box(r)}, w.getId(), pkg, covered, found, texts, leaves, budget, 0);
                        ends.put(w.getId(), solid.size());
                        bar = bar(w, region) && leaves.size() > from;
                        if (bar) for (Box b : leaves.subList(from, leaves.size())) if (b.w() * 4 < r.width()) covered.op(rect(b), Region.Op.UNION);
                    }
                    cover = cover(w, pkg, box(r), region, open);
                    met.add(w.getId());   // نافذة لم تُجب بعد تبقى جديدة، وإلّا لم يحكم عليها أحد أبدًا
                }
            }
            if (!bar) covered.op(region, Region.Op.UNION);
            if (cover != null && cover.gap && Boolean.TRUE.equals(cover.hides)) { covered.op(rect(cover.box), Region.Op.UNION); above.add(cover.box); }
            if (!region.isEmpty()) above.add(box(region.getBounds()));
            under |= w.getType() == AccessibilityWindowInfo.TYPE_APPLICATION;
        }
        if (any) { openWindows = met; covers.keySet().retainAll(open); }
        return any;
    }

    /** حدود النوافذ التي فوق النافذة المقروءة. */
    private final List<Box> above = new ArrayList<>();

    private boolean inScope(String pkg) {
        if (pkg.equals(getPackageName())) return false;
        if (book.allApps()) return true;
        return inScope.computeIfAbsent(pkg, k -> {
            try {
                ApplicationInfo a = getPackageManager().getApplicationInfo(k, 0);
                return (a.flags & (ApplicationInfo.FLAG_SYSTEM | ApplicationInfo.FLAG_UPDATED_SYSTEM_APP)) != 0;
            } catch (PackageManager.NameNotFoundException e) {
                // أندرويد يُخفي أسماء الحزم الأخرى إلّا النظاميّ منها: ما لا نراه ليس من النظام.
                return false;
            }
        });
    }

    /** @return هل في هذا الفرع نصّ؟ الأب الذي يكرّر نصّ أبنائه يُترك لهم. */
    private boolean walk(AccessibilityNodeInfo n, Flow list, Box[] up, int window, String pkg, Region covered,
                         List<Found> found, List<Box> texts, List<Box> leaves, int[] budget, int depth) {
        if (partial == null && !whole && !dropped && alone() != null) dropped = true;
        if (dropped || budget[0]-- <= 0 || depth > 80 || !n.isVisibleToUser()) return false;
        Rect r = new Rect();
        n.getBoundsInScreen(r);
        Box me = box(r);
        if (me.empty()) return false;
        long read = stamp;
        CharSequence kind = n.getClassName();
        if (kind != null && (kind.toString().endsWith("SurfaceView") || kind.toString().endsWith("TextureView")) && (picture == null || me.w() * (long) me.h() > picture.w() * (long) picture.h())) picture = me;
        if (n.isScrollable() || watcher.isList(window, me)) {
            list = watcher.flow(window, me);
            list.node = n; list.pkg = pkg; list.under = under;
            if (partial == null) list.over = above.toArray(new Box[0]);
            // تحرّكت منذ بدأنا: صفوفها التي سبق جلبها مع ما قبلها صارت قديمة.
            if (watcher.seen != seenThen && Build.VERSION.SDK_INT >= 33) { seenThen = watcher.seen; clearCache(); }
        }
        int kids = n.getChildCount(), first = solid.size();
        boolean inside = false;
        if (kids > 0) {
            Box[] chain = {me, up[0], up.length > 1 ? up[1] : up[0]};
            List<AccessibilityNodeInfo> order = new ArrayList<>(kids);
            Map<AccessibilityNodeInfo, Long> times = new java.util.IdentityHashMap<>();   // كلّ صفّ بلحظة قراءته هو، لا لحظة آخر إخوته
            for (int i = 0; i < kids; i++) {
                AccessibilityNodeInfo c = child(n, i);
                if (c != null) { order.add(c); times.put(c, stamp); }
            }
            order.sort(java.util.Comparator.comparingInt(AccessibilityNodeInfo::getDrawingOrder));   // الأخير هو الأعلى
            for (AccessibilityNodeInfo c : order) {
                stamp = times.get(c);
                inside |= walk(c, list, chain, window, pkg, covered, found, texts, leaves, budget, depth + 1);
            }
        }
        if (inside) {
            if (partial == null && (n.isScrollable() || n.isClickable()) && solid.size() > first + 1) {
                Page p = new Page();
                p.window = window; p.from = first; p.to = solid.size(); p.box = me;
                pages.add(p);
            }
            return true;
        }
        boolean hint = n.isShowingHintText();
        CharSequence cs = n.getText();
        String text = cs == null ? "" : cs.toString().trim();
        if (text.isEmpty()) { if (kids == 0) leaves.add(me); return false; }
        if (n.isPassword() || (n.isEditable() && !hint)) { leaves.add(me); texts.add(me); return true; }
        if (!TextRules.isForeign(text)) { leaves.add(me); texts.add(me); cover(text, me); return true; }

        Ink ink = ink(n, text, me, pkg);
        if (ink == null) { leaves.add(me); texts.add(me); return true; }
        Found f = new Found();
        f.window = window; f.pkg = pkg; f.text = text; f.node = me; f.at = n; f.list = list; f.time = read - Watcher.AGE; f.order = solid.size();
        f.ink = ink.rel == null ? me : new Box(me.l + ink.rel.l, me.t + ink.rel.t, me.l + ink.rel.r, me.t + ink.rel.b);
        f.seen = f.ink.clip(me);
        // سطر أكثر من ثلثه مخفيّ عند حافّة القائمة: لا يُقرأ، وترجمته شريط فوق ما يغطّيه (خانة بحث، شريط سفليّ).
        if (f.seen.h() < 8 || f.seen.h() * 10 < f.ink.h() * 7 / ink.lines) { leaves.add(f.seen); return true; }
        f.lines = ink.lines; f.size = ink.size;
        f.parent = up[0];
        for (Box b : up) { f.parent = b; if (b.w() >= f.ink.w() * 14 / 10) break; }
        // القالب لا النصّ: «Temperature 23» و«24» لونهما واحد، وإلّا بقي الرقم المتغيّر ينتظر لونه أبدًا.
        f.style = pkg + '|' + n.getViewIdResourceName() + '|' + Glossary.key(text) + '|' + n.isSelected() + n.isChecked() + n.isEnabled()
                + "|" + night;
        // خلف الحوار لون آخر يُحفظ وحده: فتحه وإغلاقه مرارًا لا يعيد القياس، ولا يترك لون إحداهما للأخرى.
        if (under) { f.open = f.style; f.style += "|under"; }
        // صفوف القائمة الواحدة بشكل واحد: صفّ جديد أثناء التمرير يأخذ لون إخوته فورًا بدل أن يمرّ إنجليزيًّا.
        if (n.getViewIdResourceName() != null) {
            f.family = pkg + '|' + n.getViewIdResourceName() + '|' + (int) f.size + '|' + me.h() + '|' + n.isSelected() + n.isChecked()
                    + n.isEnabled() + "|" + night;
        }
        texts.add(f.seen);
        solid.add(f.seen);
        leaves.add(f.seen);
        if (!covered.isEmpty()) {
            Region hit = new Region(f.seen.l, f.seen.t, f.seen.r, f.seen.b);
            if (hit.op(covered, Region.Op.INTERSECT)) return true;
        }
        found.add(f);
        return true;
    }

    /** قد يأتي من الذاكرة حالًا، وقد يُسأل عنه التطبيق: عندها نسجّل لحظة الجواب، فمنها يُعرف أين كانت القائمة. */
    private AccessibilityNodeInfo child(AccessibilityNodeInfo n, int i) {
        long asked = now();
        AccessibilityNodeInfo c = Asker.ask(() -> partial != null && Build.VERSION.SDK_INT >= 33
                ? n.getChild(i, AccessibilityNodeInfo.FLAG_PREFETCH_DESCENDANTS_DEPTH_FIRST | AccessibilityNodeInfo.FLAG_PREFETCH_UNINTERRUPTIBLE) : n.getChild(i));
        long got = now();
        if (got - asked > 1) stamp = got - (got - asked) / 2;
        return c;
    }

    private static Box box(Rect r) { return new Box(r.left, r.top, r.right, r.bottom); }

    /** مكان الحروف نفسها داخل العنصر وحجمها، من أندرويد مباشرة. يُحفظ نسبيًّا فيبقى صالحًا مع التمرير. */
    private Ink ink(AccessibilityNodeInfo n, String text, Box me, String pkg) {
        String name = pkg + "|" + n.getViewIdResourceName() + "|" + text + "|", key = name + me.w() + "x" + me.h();
        Ink k = inks.get(key);
        if (k == null && (k = shapes.ink(key)) != null) inks.put(key, k);
        if (k != null) return k;
        k = new Ink();
        k.lines = 1;
        // كلّ قياس نداء ينتظر خيط واجهة التطبيق الآخر: حصّة محدودة لكلّ قراءة، والباقي في التي تليها.
        // الوقت وقت القياس وحده لا وقت قراءة الشجرة، وواحد على الأقلّ كلّ مرّة: تطبيق مشغول بحركته كان يأكلها فلا يُترجم منه شيء.
        if (inkLeft <= 0 && inkAsked > 0) { unmeasured++; return null; }
        int tries = inkTries.merge(key, 1, Integer::sum);
        // من لم يُجب مرّتين يُسأل قراءة ويُترك قراءة، فلا يأكل وحده حصّة من بعده.
        if (tries > 2 && tries % 2 == 0) { if (tries < 12) unmeasured++; return null; }
        boolean sure = false, passing = false;
        long asked = now();
        inkAsked++;
        Bundle args = new Bundle();
        args.putInt(AccessibilityNodeInfo.EXTRA_DATA_TEXT_CHARACTER_LOCATION_ARG_START_INDEX, 0);
        args.putInt(AccessibilityNodeInfo.EXTRA_DATA_TEXT_CHARACTER_LOCATION_ARG_LENGTH, n.getText() == null ? 0 : n.getText().length());
        if (Asker.ask(() -> n.refreshWithExtraData(AccessibilityNodeInfo.EXTRA_DATA_TEXT_CHARACTER_LOCATION_KEY, args))) {
            Parcelable[] chars = n.getExtras().getParcelableArray(AccessibilityNodeInfo.EXTRA_DATA_TEXT_CHARACTER_LOCATION_KEY);
            RectF all = null;
            float line = Float.NaN;
            int lines = 0;
            if (chars != null) for (Parcelable c : chars) {
                if (!(c instanceof RectF) || ((RectF) c).isEmpty()) continue;
                RectF q = (RectF) c;
                if (all == null) all = new RectF(q); else all.union(q);
                if (Float.isNaN(line) || Math.abs(q.top - line) > q.height() / 2) { lines++; line = q.top; }
            }
            if (all != null) {
                Rect now = new Rect();
                n.getBoundsInScreen(now);
                Box b = new Box((int) all.left, (int) all.top, (int) Math.ceil(all.right), (int) Math.ceil(all.bottom));
                if (!b.clip(box(now)).empty() && Math.abs(now.width() - me.w()) <= 1 && Math.abs(now.height() - me.h()) <= 1) {
                    k.rel = new Box(b.l - now.left, b.t - now.top, b.r - now.left, b.b - now.top);
                    k.lines = Math.max(1, lines);
                    sure = true;
                    // سطر يقصّه طرف القائمة: موضعه داخل الجزء الظاهر يتغيّر مع كلّ حركة، فلا يُحفظ.
                    passing = b.t < now.top - 2 || b.b > now.bottom + 2;
                }
            }
        }
        inkLeft -= now() - asked;
        // عنصر يدعم القياس ولم يُجب بعد (النصّ يُبنى أو يتحرّك): نعيد. ومن لا يدعمه نقبل حدوده من أوّل مرّة.
        boolean supported = n.getAvailableExtraData().contains(AccessibilityNodeInfo.EXTRA_DATA_TEXT_CHARACTER_LOCATION_KEY);
        // ومن لا يُجيب أبدًا حروفه خارج الظاهر (أيقونة تحتها اسم مخفيّ): حدوده هي الأيقونة، فلا نرسم فوقها.
        if (!sure && supported) { if (tries < 12) unmeasured++; return null; }
        float density = getResources().getDisplayMetrics().density;
        k.size = k.rel != null ? k.rel.h() / (float) k.lines / 1.17f : Math.min(me.h() * 0.72f, 28 * density);
        inkTries.remove(key);
        // نصّ يسبح بين بكسلين يزيد عرضه بكسلًا وينقص: هو نفسه.
        if (!passing) for (int w = -1; w <= 1; w++) for (int h = -1; h <= 1; h++) {
            if (w == 0 && h == 0) { inks.put(key, k); shapes.changed(); } else inks.putIfAbsent(name + (me.w() + w) + "x" + (me.h() + h), k);
        }
        return k;
    }

    // ── الألوان
    private int[] style(Found f) {
        boolean trust = !doubt.contains(f.style);
        int[] s = trust ? styles.get(f.style) : null;
        if (trust && s == null && (s = shapes.style(f.style)) != null) styles.put(f.style, s);
        // أوّل مرّة خلف حوار: يبقى العربيّ بلونه السابق حتّى تصحّحه المراجعة، ولا يرجع إنجليزيًّا.
        if (trust && s == null && f.open != null && (s = styles.get(f.open)) != null) styles.put(f.style, s);
        if (s != null) return s;
        Sample m = samples.remove(f.style);
        // العيّنة تُعتمد إن بقي السطر في مكانه بعد اللقطة، أي أنّها أُخذت من شاشة ساكنة.
        if (m != null && m.box.near(f.ink, drifts(f) ? DRIFT : 2)) {
            styles.put(f.style, m.style);
            sampledAt.put(f.style, now());
            doubt.remove(f.style);
            shapes.changed();
            if (f.family != null) vote(f.family, m.style);
            return m.style;
        }
        // ثلاثة إخوة اتّفقوا على اللون: الرابع يأخذه فورًا، والمراجعة تصحّحه إن اختلف.
        if (trust && f.family != null && (partial != null || votes.getOrDefault(f.family, 0) >= FAMILY_VOTES) && (s = styles.get(f.family)) != null) { styles.put(f.style, s); return s; }
        // شاشة محميّة من التصوير: ألوان محايدة خير من بقاء الإنجليزيّ.
        if (blind >= 3) return night == Configuration.UI_MODE_NIGHT_NO ? new int[]{0xFFF3F4F6, 0xFF16181C} : new int[]{0xFF1A1D23, 0xFFF2F3F5};
        return null;
    }

    /** أزواج يركب نصّ أحدها على الآخر — للتشخيص. */
    private int crowded() {
        int n = 0;
        List<Label> v = visible;
        for (int i = 0; i < v.size(); i++) for (int j = i + 1; j < v.size(); j++) {
            Label a = v.get(i), b = v.get(j);
            if (a.windowId == b.windowId && a.painted != null && b.painted != null && a.ink.sameRow(b.ink) && a.painted.hits(b.painted)) n++;
        }
        return n;
    }

    private boolean drifts(Found f) { Long since = waits.get(f.style); return since != null && now() - since > DRIFT_MS; }

    private void vote(String family, int[] style) {
        int[] was = styles.put(family, style);
        boolean same = was != null && !ColorSampler.differ(was[0], style[0]) && !ColorSampler.differ(was[1], style[1]);
        votes.put(family, same ? votes.getOrDefault(family, 0) + 1 : 1);
    }

    /**
     * نصّ رُسم فوقه نصّ آخر بأيّ لغة (قائمة تمرّ تحت شريط ثابت، أو صفحة فُتحت فوق صفحة بقيت تحتها): المخفيّ لا يُترجم،
     * وإلّا ظهرت ترجمته فوق الصفحة التي تغطّيه.
     */
    private void dropCovered(List<Found> found) {
        found.removeIf(f -> {
            for (int j = f.order + 1, end = ends.getOrDefault(f.window, solid.size()); j < end; j++) {
                Box c = f.seen.clip(solid.get(j));
                if (!c.empty() && c.h() * 4 >= Math.min(f.seen.h(), solid.get(j).h()) && c.w() >= 8) return true;
            }
            for (Page p : pages) if (p.window == f.window && p.from > f.order && f.seen.clip(p.box).equals(f.seen) && amid(f.seen, p)) return true;
            return false;
        });
    }

    /** بين نصوص الصفحة (فوقه نصّ منها، ومعه أو تحته نصّ): هي فوقه. ترويسة شفّافة فوق قائمة أو ذيل تحتها ليسا كذلك. */
    private boolean amid(Box b, Page p) {
        boolean over = false, below = false;
        for (int i = p.from; i < p.to; i++) { Box t = solid.get(i); over |= t.b <= b.t + 4; below |= t.b > b.t + 4; }
        return over && below;
    }

    /** أماكن النصوص كما رُسمت بترتيبها، وآخر رقم لكلّ نافذة. */
    private final List<Box> solid = new ArrayList<>();
    private final Map<Integer, Integer> ends = new HashMap<>();

    /** مكان نصّ لم نقِس حروفه: يُعتمد إن كان العنصر على قدر نصّه، فعنصر عريض قد يكون أغلبه فارغًا. */
    private void cover(String text, Box me) {
        int w = 0;
        for (int i = 0; i < text.length(); i++) w += text.charAt(i) > 0x2E7F ? 10 : 6;
        if (me.w() <= w * me.h() * 16 / 100) solid.add(me);
    }

    /** نصّ حوله هامش ضيّق: زرّ له خلفيّة غالبًا، فلا يُكتب فوق حافّته. */
    private static boolean button(Found f) { int pad = f.node.w() - f.ink.w(); return pad > 8 && pad < 100; }

    private static String mark(Label l) { return where(l.style, l.ink); }

    /** لقطة واحدة لعملين: لون سطر جديد من حروفه قبل تغطيتها، ومراجعة ما رُسم بلون ما حوله. */
    private void shoot(List<Found> list, List<Label> shown, List<Box> kept, boolean calm) {
        long fresh = publishedAt + 130 - now();
        if (list.isEmpty() && fresh > 0) {
            // رسمنا الآن: تُنتظر وصلته إلى الشاشة لا القراءة التالية، فصفحة فيها رقم يتبدّل كلّ ثانية ترسم في كلّ قراءة ولا يأتي دورها أبدًا.
            long of = scannedAt;
            work.postDelayed(() -> { if (scannedAt == of && publishedAt + 120 < now()) shoot(list, shown, kept, calm); }, fresh);
            return;
        }
        List<Found> still = new ArrayList<>();
        for (Found f : list) {
            Box b = lastBoxes.get(f.window + "|" + f.style + "|" + f.ink.t / 8);
            if ((b != null && b.near(f.ink, 2)) || drifts(f)) still.add(f);
        }
        // المراجعة بعد أن يصل الرسم إلى الشاشة.
        List<Label> check = now() - publishedAt > 120 ? shown : new ArrayList<>();
        long wait = lastShot + SHOT_GAP - now();
        boolean later = still.size() < list.size() || check.size() < shown.size();
        if (later || wait > 0 || shooting) request(Math.max(60, shooting ? 60 : wait));
        if ((still.isEmpty() && check.isEmpty() && eyes.wants(calm, now()) != 0 && nextJudge() > now()) || wait > 0 || shooting) return;
        boolean settled = calm && now() - publishedAt > 120;
        if (!list.isEmpty()) for (Found f : list) kept.add(f.seen);
        shooting = true;
        lastShot = now();
        takeScreenshot(Display.DEFAULT_DISPLAY, r -> { Handler w = work; if (w != null) w.post(r); }, new TakeScreenshotCallback() {
            @Override public void onSuccess(ScreenshotResult shot) {
                shooting = false;
                Bitmap hard = Bitmap.wrapHardwareBuffer(shot.getHardwareBuffer(), shot.getColorSpace());
                Bitmap soft = hard == null ? null : hard.copy(Bitmap.Config.ARGB_8888, false);
                shot.getHardwareBuffer().close();
                if (soft != null && (watcher.active() == null || now() - stillAt > DRIFT_MS)) {
                    learn(soft, still);
                    if (!covers.isEmpty()) judge(soft);
                    review(soft, check);
                    if (settled && watcher.active() == null) eyes.look(soft, visible, kept, now());
                    if (clean != null) clean.recycle();
                    clean = still.isEmpty() || eyes.holds(soft) ? null : soft;
                    if (clean == null && !eyes.holds(soft)) soft.recycle();
                }
                request(0);
            }
            @Override public void onFailure(int code) {
                shooting = false;
                if (code != ERROR_TAKE_SCREENSHOT_INTERVAL_TIME_SHORT) blind++;
                Log.w(Book.TAG, "screenshot: " + code);
                request(SHOT_GAP);
            }
        });
    }

    private void learn(Bitmap soft, List<Found> still) {
        boolean black = !still.isEmpty();
        cleanFor.clear();
        for (Found f : still) {
            int[] px = pixels(soft, f.seen.l - 4, f.seen.t, f.seen.r + 4, f.seen.b);
            for (int i = 0; black && i < px.length; i++) if (px[i] != 0xFF000000) black = false;
            int[] style = ColorSampler.sample(px);
            if (style == null) { noText.merge(f.style, 1, Integer::sum); continue; }
            Sample s = new Sample();
            s.box = f.ink; s.style = style;
            samples.put(f.style, s);
            cleanFor.add(f.style);
        }
        if (black) blind++; else if (!still.isEmpty()) blind = 0;
    }

    /** الخلفيّة تغيّرت بعد أخذ لونها، أو أُخذ وسط حركة: يُصحَّح من البكسلات حول المستطيل المرسوم. */
    private void review(Bitmap soft, List<Label> check) {
        if (check.isEmpty()) return;
        misfit = 0;
        boolean repaint = false;
        Set<Label> waiting = new HashSet<>(), wrong = new HashSet<>();
        for (Cover c : covers.values()) if (c.gap && (c.hides == null || c.hides || c.next < Long.MAX_VALUE)) waiting.addAll(c.below);
        for (Label l : check) {
            Box p = l.painted;
            // تحت نافذة لم يُحكم عليها: ما حوله الآن قد يكون صورتها لا صفحته.
            if (p == null || !visible.contains(l) || waiting.contains(l)) continue;
            checked.add(mark(l));
            int[] e = edges(soft, p, visible);
            boolean seen = l.around != null;
            l.around = e;
            Ground g = Ground.of(e, l.color, l.ground != null ? l.ground.background : l.background, p.w(), p.h()), was = l.ground != null ? l.ground : new Ground(l.background, l.color, null);
            if (g == null) continue;
            String key = mark(l);
            // رُسم بلون محفوظ ولم تره لقطة قطّ، وحوله لون آخر تمامًا: قد لا يكون نصّه ظاهرًا أصلًا، فيزول حتّى تُرى حروفه.
            if (!seen && l.ground != null && !was.like(g) && ColorSampler.far(was.background, g.background) && now() - sampledAt.getOrDefault(l.style, 0L) > 5000) {
                doubt.add(l.style); styles.remove(l.style); grounds.remove(key); shapes.drop(l.style, key); wrong.add(l);
                continue;
            }
            // لون الحروف لا يتبدّل إلّا إن صار غير مقروء.
            if (was.like(g)) { if (l.ground == null) { l.ground = was; grounds.put(key, was); } continue; }
            int[] fix = fixes.computeIfAbsent(key, k -> new int[2]);
            int second = (int) (now() / 1000);
            if (second - fix[1] > 30) fix[0] = 0;
            fix[1] = second;
            // خلفيّة لا تكفّ عن التبدّل (فيديو تحت السطر): تُلاحَق مرّة كلّ نظرة، ولا تشغل القراءة.
            if (fix[0]++ < 3) { misfit++; checked.remove(key); }
            grounds.put(key, g);
            if (g.patch == null) styles.put(l.style, new int[]{g.background, g.color});
            shapes.changed();
            if (g.color == l.color) { l.ground = g; repaint = true; }
        }
        if (!wrong.isEmpty()) {
            List<Label> stay = new ArrayList<>(store.shown());
            stay.removeAll(wrong);
            store.replace(stay);
            publish();
            request(0);
        }
        if (repaint) main.post(() -> { if (view != null) view.invalidate(); });
    }

    static int[] pixels(Bitmap b, int left, int top, int right, int bottom) {
        Box x = new Box(left, top, right, bottom).clip(new Box(0, 0, b.getWidth(), b.getHeight()));
        if (x.empty()) return new int[0];
        int[] px = new int[x.w() * x.h()];
        b.getPixels(px, 0, x.w(), x.l, x.t, x.w(), x.h());
        return px;
    }

    private static <V> Map<String, V> lru(int max) {
        return new LinkedHashMap<String, V>(64, 0.75f, true) {
            @Override protected boolean removeEldestEntry(Map.Entry<String, V> e) { return size() > max; }
        };
    }

    /** + مرسوم، ~ مخفيّ لأنّه يتحرّك، - بلا ترجمة. adb shell dumpsys activity service com.omran.screenar — أرقام القياس، بها يُعرف الناقص والوميض لا بالظنّ. */
    @Override protected void dump(FileDescriptor fd, PrintWriter out, String[] args) {
        if (BuildConfig.DEBUG && args != null && java.util.Arrays.asList(args).contains("lose")) watcher.lose();
        if (BuildConfig.DEBUG && args != null && java.util.Arrays.asList(args).contains("fresh")) { slip = 0; late = 0; }   // كلّ مشهد في الفحص يُقاس وحده
        synchronized (trace) { for (String t : trace) out.println("  scan " + t); }
        out.println("shown=" + store.shown().size() + " visible=" + (view == null ? 0 : view.count()) + " touches=" + touches + " announced=" + announced + " watched=" + (watcher == null ? 0 : watcher.seen) + " lost=" + (watcher == null ? 0 : watcher.lostTimes) + " crowded=" + crowded() + " missing=" + missing.size() + " pending=" + (unmeasured + colorless + opening.held) + " hidden=" + hidden + " noanswer=" + asker.late + "/" + (watcher == null ? 0 : watcher.asker.late) + " misfit=" + misfit + " covers=" + covers.size() + " seen=" + (eyes == null ? 0 : eyes.count()) + " slip=" + slip + " late=" + late + " flickers=" + store.flickers
                + " redraws=" + store.redraws + " scans=" + store.scans + " unreadable=" + unread
                + " lastScanMs=" + scanMillis + " maxScanMs=" + maxScanMillis);
        if (!coverLog.isEmpty()) out.println("covers:" + coverLog);
        if (store.lastFlicker != null) out.println("  flicker " + store.lastFlicker);
        out.println(book == null ? "not connected" : book.stats());
        for (Label l : new ArrayList<>(store.shown())) out.println((view != null && view.draws(l) ? "  + " : "  ~ ") + l.original.replace('\n', ' ') + " => " + l.arabic + " " + l.ink);
        if (eyes != null) eyes.dump(out);
        for (String m : missing) out.println("  - " + m.replace('\n', ' '));
    }
}
