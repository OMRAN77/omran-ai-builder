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

import com.omran.screenar.core.Box;
import com.omran.screenar.core.ColorSampler;
import com.omran.screenar.core.Glossary;
import com.omran.screenar.core.Label;
import com.omran.screenar.core.LabelStore;
import com.omran.screenar.core.Placement;
import com.omran.screenar.core.TextRules;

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
 * تقرأ نصوص الشاشة وترسم العربيّة فوق الإنجليزيّ منها.
 *
 * لماذا خدمة وصول لا «الظهور فوق التطبيقات»؟ (١) ذاك الإذن يرسم ولا يقرأ. (٢) منذ أندرويد 12 تُسقَط كلّ لمسة تمرّ عبر
 * طبقة TYPE_APPLICATION_OVERLAY معتمة — أزرار السيارة تحتها تموت. TYPE_ACCESSIBILITY_OVERLAY مستثناة من ذلك.
 */
public final class ScreenService extends AccessibilityService {
    private static final int SCAN_GAP = 80, SCROLL_GAP = 24, SCROLL_TAIL = 350, SHOT_GAP = 360, STYLE_WAIT = 900, INK_BUDGET = 150;
    private static final int MAX_NODES = 4000;
    private static final String SYSTEM_UI = "com.android.systemui";

    private final Handler main = new Handler(Looper.getMainLooper());
    private HandlerThread thread;
    private Handler work;
    private Book book;
    private OverlayView view;
    private final LabelStore store = new LabelStore();
    private final SharedPreferences.OnSharedPreferenceChangeListener prefsChanged = (p, k) -> wipe();

    // ── توقيت القراءة (خيط work وحده، إلّا scrollUntil)
    private volatile long scrollUntil;
    private long scanDue = Long.MAX_VALUE, lastScan;
    private final Runnable scanTask = this::scan;
    private final Runnable settleSoon = () -> request(0), settleLate = this::deepScan;

    // ── ذاكرة الشكل
    private final Map<String, Ink> inks = lru(1500);
    private final Map<String, int[]> styles = lru(3000);
    private final Map<String, Long> wanted = new HashMap<>();
    private final Map<String, Sample> samples = new HashMap<>();
    private Map<String, Box> lastBoxes = new HashMap<>();
    private final Map<String, Boolean> inScope = new HashMap<>();
    private boolean shooting;
    private long lastShot, scanMillis, maxScanMillis;
    private int night, unread, unmeasured, colorless;
    private long inkDeadline;
    private final Map<String, Integer> inkTries = lru(1500);
    /** بداية آخر قراءة اكتملت، وآخر تبدّل صفحة — لحارس الترجمة العالقة. */
    private volatile long scannedAt, pageAt;
    private volatile List<String> missing = new ArrayList<>();

    private static final class Ink { Box rel; int lines; float size; }
    private static final class Sample { Box box; int[] style; }

    /** نصّ إنجليزيّ عُثر عليه في هذه القراءة. */
    private static final class Found {
        int window; String pkg, text, style, family; Box node, parent, ink, seen; int lines; float size;
    }

    @Override protected void onServiceConnected() {
        book = Book.get(this);
        night = nightOf(getResources().getConfiguration());
        thread = new HandlerThread("screen-reader");
        thread.start();
        work = new Handler(thread.getLooper());
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                        | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
                        | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
                PixelFormat.TRANSLUCENT);
        p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
        p.setFitInsetsTypes(0);
        p.setTitle("ScreenAr");
        p.windowAnimations = 0;
        view = new OverlayView(this);
        getSystemService(WindowManager.class).addView(view, p);
        book.onNew = () -> request(40);
        book.prefs.registerOnSharedPreferenceChangeListener(prefsChanged);
        book.download(false);
        request(0);
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) {
        if (work == null || !book.on()) return;
        int type = e.getEventType();
        if (type == AccessibilityEvent.TYPE_VIEW_SCROLLED) {
            scrollUntil = SystemClock.uptimeMillis() + SCROLL_TAIL;
            request(0);
        } else {
            boolean page = type == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED || type == AccessibilityEvent.TYPE_WINDOWS_CHANGED;
            request(page ? 0 : 30);
            if (page) {
                // جهاز مزدحم والقراءة تأخّرت: تُخفى ترجمة الصفحة السابقة ولا تبقى فوق الجديدة.
                long at = pageAt = SystemClock.uptimeMillis();
                main.postDelayed(() -> {
                    Handler w = work;
                    if (view == null || w == null || scannedAt >= at || pageAt != at) return;
                    view.show(new ArrayList<>());
                    w.post(() -> { if (scannedAt < at) store.clear(now()); });
                }, LabelStore.LOST_MS);
            }
        }
        // قراءتان مؤكَّدتان بعد أن تهدأ الشاشة: نصّ يصل متأخّرًا أو بعد حركة لا يبقى إنجليزيًّا.
        work.removeCallbacks(settleSoon);
        work.postDelayed(settleSoon, 300);
        work.removeCallbacks(settleLate);
        work.postDelayed(settleLate, 1200);
    }

    @Override public void onInterrupt() { /* لا صوت ولا اهتزاز نوقفه */ }

    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        int n = nightOf(c);
        if (work == null) return;
        work.post(() -> { night = n; inks.clear(); samples.clear(); });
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
        work = null;
    }

    private void wipe() {
        Handler w = work;
        if (w == null) return;
        w.post(() -> {
            if (store.clear(now())) publish();
            samples.clear();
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
            long gap = now() < scrollUntil ? SCROLL_GAP : Math.max(SCAN_GAP, scanMillis * 3);
            long due = Math.max(now() + delay, lastScan + gap);
            if (due >= scanDue) return;
            w.removeCallbacks(scanTask);
            scanDue = due;
            w.postAtTime(scanTask, due);
        });
    }

    private void deepScan() {
        // تطبيقات لا تُعلن تغيّر نصوصها: نقرأها من المصدر لا من ذاكرة النظام.
        if (Build.VERSION.SDK_INT >= 33) clearCache();
        request(0);
    }

    // ── القراءة
    private void scan() {
        scanDue = Long.MAX_VALUE;
        if (!book.on()) return;
        long start = now();
        boolean scrolling = start < scrollUntil;
        if (scrolling && Build.VERSION.SDK_INT >= 33) clearCache();
        unmeasured = 0;
        inkDeadline = start + INK_BUDGET;
        List<Found> found = new ArrayList<>();
        List<Box> texts = new ArrayList<>(), leaves = new ArrayList<>();
        boolean readable;
        try {
            readable = readWindows(found, texts, leaves);
        } catch (RuntimeException e) {
            // نافذة اختفت وسط القراءة.
            Log.w(Book.TAG, "read: " + e);
            readable = false;
        }
        if (!readable) {
            unread++;
            if (store.unreadable(now())) publish();
            if (store.holding) request(60);
        } else {
            List<Label> fresh = new ArrayList<>();
            List<Found> noStyle = new ArrayList<>();
            List<String> left = new ArrayList<>();
            Map<String, Box> boxes = new HashMap<>();
            Set<String> seen = new HashSet<>();
            for (Found f : found) {
                seen.add(f.style);
                String ar = book.translate(f.text, !SYSTEM_UI.equals(f.pkg));
                if (ar == null || ar.equals(f.text)) { if (!TextRules.keepAsIs(f.text)) left.add(f.text); continue; }
                boxes.put(f.window + "|" + f.style + "|" + f.ink.t / 8, f.ink);
                int[] style = style(f);
                if (style == null) { noStyle.add(f); continue; }
                int anchor = Placement.anchor(f.ink, f.node, f.parent);
                Box room = Placement.room(f.ink, f.node, f.parent, anchor, leaves);
                Label l = new Label(f.window, f.text, ar, f.ink, room, anchor, f.lines, f.size, style[0], style[1]);
                if (f.seen.h() < f.ink.h() - 2) l.clip = f.seen;
                fresh.add(l);
            }
            missing = left;
            wanted.keySet().retainAll(seen);
            if (store.update(fresh, texts, now())) publish();
            if (!noStyle.isEmpty()) shoot(noStyle);
            lastBoxes = boxes;
            colorless = noStyle.size();
            scannedAt = start;
            if (unmeasured > 0) request(0);
            if (store.holding) request(LabelStore.GRACE_MS / 2);
        }
        lastScan = now();
        scanMillis = lastScan - start;
        maxScanMillis = Math.max(maxScanMillis, scanMillis);
        if (scrolling) request(SCROLL_GAP);
    }

    private void publish() {
        List<Label> l = new ArrayList<>(store.shown());
        for (Label x : l) if (x.drawn == null) x.drawn = OverlayView.fit(x);
        main.post(() -> { if (view != null) view.show(l); });
    }

    private boolean readWindows(List<Found> found, List<Box> texts, List<Box> leaves) {
        List<AccessibilityWindowInfo> windows = getWindows();   // الأعلى أوّلًا
        if (windows.isEmpty()) return false;
        boolean any = false;
        Region covered = new Region();
        int[] budget = {MAX_NODES};
        for (AccessibilityWindowInfo w : windows) {
            if (w.getType() == AccessibilityWindowInfo.TYPE_ACCESSIBILITY_OVERLAY) continue;
            Region region = new Region();
            if (Build.VERSION.SDK_INT >= 33) w.getRegionInScreen(region);
            else { Rect r = new Rect(); w.getBoundsInScreen(r); region.set(r); }
            if (w.getType() != AccessibilityWindowInfo.TYPE_INPUT_METHOD) {
                AccessibilityNodeInfo root = Build.VERSION.SDK_INT >= 33
                        ? w.getRoot(AccessibilityNodeInfo.FLAG_PREFETCH_DESCENDANTS_HYBRID) : w.getRoot();
                if (root == null) {
                    // النافذة الأماميّة وحدها تجعل القراءة ناقصة؛ غيرها قد لا يُقرأ أبدًا.
                    if (w.isActive()) return false;
                } else {
                    any = true;
                    String pkg = String.valueOf(root.getPackageName());
                    if (inScope(pkg)) {
                        Rect r = new Rect();
                        root.getBoundsInScreen(r);
                        walk(root, new Box[]{box(r)}, w.getId(), pkg, covered, found, texts, leaves, budget, 0);
                    }
                }
            }
            covered.op(region, Region.Op.UNION);
        }
        return any;
    }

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
    private boolean walk(AccessibilityNodeInfo n, Box[] up, int window, String pkg, Region covered,
                         List<Found> found, List<Box> texts, List<Box> leaves, int[] budget, int depth) {
        if (budget[0]-- <= 0 || depth > 80 || !n.isVisibleToUser()) return false;
        Rect r = new Rect();
        n.getBoundsInScreen(r);
        Box me = box(r);
        if (me.empty()) return false;
        int kids = n.getChildCount();
        boolean inside = false;
        if (kids > 0) {
            Box[] chain = {me, up[0], up.length > 1 ? up[1] : up[0]};
            for (int i = 0; i < kids; i++) {
                AccessibilityNodeInfo c = n.getChild(i);
                if (c != null) inside |= walk(c, chain, window, pkg, covered, found, texts, leaves, budget, depth + 1);
            }
        }
        if (inside) return true;
        boolean hint = n.isShowingHintText();
        CharSequence cs = n.getText();
        String text = cs == null ? "" : cs.toString().trim();
        if (text.isEmpty()) { if (kids == 0) leaves.add(me); return false; }
        if (n.isPassword() || (n.isEditable() && !hint)) { leaves.add(me); texts.add(me); return true; }
        if (!TextRules.isEnglish(text)) { leaves.add(me); texts.add(me); return true; }

        Ink ink = ink(n, text, me, window);
        if (ink == null) { leaves.add(me); texts.add(me); unmeasured++; return true; }
        Found f = new Found();
        f.window = window; f.pkg = pkg; f.text = text; f.node = me;
        f.ink = ink.rel == null ? me : new Box(me.l + ink.rel.l, me.t + ink.rel.t, me.l + ink.rel.r, me.t + ink.rel.b);
        f.seen = f.ink.clip(me);
        // شريحة أرفع من أن تُقرأ (اسم أيقونة مخفيّ تحت الشريط السفليّ): لا تُرسم فوقها ترجمة.
        if (f.seen.h() < 8 || f.seen.h() * 4 < f.ink.h() / ink.lines) { leaves.add(f.seen); return true; }
        f.lines = ink.lines; f.size = ink.size;
        f.parent = up[0];
        for (Box b : up) { f.parent = b; if (b.w() >= f.ink.w() * 14 / 10) break; }
        // القالب لا النصّ: «Temperature 23» و«24» لونهما واحد، وإلّا بقي الرقم المتغيّر ينتظر لونه أبدًا.
        f.style = pkg + '|' + n.getViewIdResourceName() + '|' + Glossary.key(text) + '|' + n.isSelected() + n.isChecked() + n.isEnabled()
                + "|" + night;
        // صفوف القائمة الواحدة بشكل واحد: صفّ جديد أثناء التمرير يأخذ لون إخوته فورًا بدل أن يمرّ إنجليزيًّا.
        if (n.getViewIdResourceName() != null) {
            f.family = pkg + '|' + n.getViewIdResourceName() + '|' + (int) f.size + '|' + me.h() + '|' + n.isSelected() + n.isChecked()
                    + n.isEnabled() + "|" + night;
        }
        texts.add(f.seen);
        leaves.add(f.seen);
        if (!covered.isEmpty()) {
            Region hit = new Region(f.seen.l, f.seen.t, f.seen.r, f.seen.b);
            if (hit.op(covered, Region.Op.INTERSECT)) return true;
        }
        found.add(f);
        return true;
    }

    private static Box box(Rect r) { return new Box(r.left, r.top, r.right, r.bottom); }

    /** مكان الحروف نفسها داخل العنصر وحجمها، من أندرويد مباشرة. يُحفظ نسبيًّا فيبقى صالحًا مع التمرير. */
    private Ink ink(AccessibilityNodeInfo n, String text, Box me, int window) {
        String key = window + "|" + n.getViewIdResourceName() + "|" + text + "|" + me.w() + "x" + me.h();
        Ink k = inks.get(key);
        if (k != null) return k;
        k = new Ink();
        k.lines = 1;
        // كلّ قياس نداء ينتظر خيط واجهة التطبيق الآخر: حصّة محدودة لكلّ قراءة، والباقي في التي تليها.
        if (now() > inkDeadline) return null;
        int tries = inkTries.merge(key, 1, Integer::sum);
        boolean sure = false, passing = false;
        Bundle args = new Bundle();
        args.putInt(AccessibilityNodeInfo.EXTRA_DATA_TEXT_CHARACTER_LOCATION_ARG_START_INDEX, 0);
        args.putInt(AccessibilityNodeInfo.EXTRA_DATA_TEXT_CHARACTER_LOCATION_ARG_LENGTH, n.getText() == null ? 0 : n.getText().length());
        if (n.refreshWithExtraData(AccessibilityNodeInfo.EXTRA_DATA_TEXT_CHARACTER_LOCATION_KEY, args)) {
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
                if (!b.clip(box(now)).empty() && now.width() == me.w() && now.height() == me.h()) {
                    k.rel = new Box(b.l - now.left, b.t - now.top, b.r - now.left, b.b - now.top);
                    k.lines = Math.max(1, lines);
                    sure = true;
                    // سطر يقصّه طرف القائمة: موضعه داخل الجزء الظاهر يتغيّر مع كلّ حركة، فلا يُحفظ.
                    passing = b.t < now.top - 2 || b.b > now.bottom + 2;
                }
            }
        }
        // عنصر يدعم القياس ولم يُجب بعد (النصّ يُبنى أو يتحرّك): نعيد. ومن لا يدعمه نقبل حدوده من أوّل مرّة.
        boolean supported = n.getAvailableExtraData().contains(AccessibilityNodeInfo.EXTRA_DATA_TEXT_CHARACTER_LOCATION_KEY);
        if (!sure && supported && tries < 12) return null;
        float density = getResources().getDisplayMetrics().density;
        k.size = k.rel != null ? k.rel.h() / (float) k.lines / 1.17f : Math.min(me.h() * 0.72f, 28 * density);
        inkTries.remove(key);
        if (!passing) inks.put(key, k);
        return k;
    }

    // ── الألوان
    private int[] style(Found f) {
        int[] s = styles.get(f.style);
        if (s != null) return s;
        Sample m = samples.remove(f.style);
        // العيّنة تُعتمد إن بقي السطر في مكانه بعد اللقطة، أي أنّها أُخذت من شاشة ساكنة.
        if (m != null && m.box.near(f.ink, 2)) { 
            styles.put(f.style, m.style);
            if (f.family != null) styles.put(f.family, m.style);
            wanted.remove(f.style);
            return m.style;
        }
        if (f.family != null && now() < scrollUntil && (s = styles.get(f.family)) != null) { styles.put(f.style, s); return s; }
        Long since = wanted.get(f.style);
        if (since == null) { wanted.put(f.style, now()); return null; }
        if (now() - since < STYLE_WAIT || now() < scrollUntil) return null;
        // شاشة محميّة من التصوير أو لا تهدأ: ألوان محايدة خير من بقاء الإنجليزيّ.
        return night == Configuration.UI_MODE_NIGHT_NO ? new int[]{0xFFF3F4F6, 0xFF16181C} : new int[]{0xFF1A1D23, 0xFFF2F3F5};
    }

    private void shoot(List<Found> list) {
        List<Found> still = new ArrayList<>();
        for (Found f : list) {
            Box b = lastBoxes.get(f.window + "|" + f.style + "|" + f.ink.t / 8);
            if (b != null && b.near(f.ink, 2)) still.add(f);
        }
        long wait = lastShot + SHOT_GAP - now();
        if (still.size() < list.size() || wait > 0 || shooting) request(Math.max(50, shooting ? 50 : wait));
        if (still.isEmpty() || wait > 0 || shooting) return;
        shooting = true;
        lastShot = now();
        takeScreenshot(Display.DEFAULT_DISPLAY, r -> { Handler w = work; if (w != null) w.post(r); }, new TakeScreenshotCallback() {
            @Override public void onSuccess(ScreenshotResult shot) {
                shooting = false;
                Bitmap hard = Bitmap.wrapHardwareBuffer(shot.getHardwareBuffer(), shot.getColorSpace());
                Bitmap soft = hard == null ? null : hard.copy(Bitmap.Config.ARGB_8888, false);
                shot.getHardwareBuffer().close();
                if (soft != null) {
                    Box screen = new Box(0, 0, soft.getWidth(), soft.getHeight());
                    for (Found f : still) {
                        Box b = new Box(f.seen.l - 4, f.seen.t, f.seen.r + 4, f.seen.b).clip(screen);
                        if (b.empty()) continue;
                        int[] px = new int[b.w() * b.h()];
                        soft.getPixels(px, 0, b.w(), b.l, b.t, b.w(), b.h());
                        int[] style = ColorSampler.sample(px);
                        if (style == null) continue;
                        Sample s = new Sample();
                        s.box = f.ink; s.style = style;
                        samples.put(f.style, s);
                    }
                    soft.recycle();
                }
                request(0);
            }
            @Override public void onFailure(int code) {
                shooting = false;
                Log.w(Book.TAG, "screenshot: " + code);
                request(STYLE_WAIT / 2);
            }
        });
    }

    private static <V> Map<String, V> lru(int max) {
        return new LinkedHashMap<String, V>(64, 0.75f, true) {
            @Override protected boolean removeEldestEntry(Map.Entry<String, V> e) { return size() > max; }
        };
    }

    /** adb shell dumpsys activity service com.omran.screenar — أرقام القياس، بها يُعرف الناقص والوميض لا بالظنّ. */
    @Override protected void dump(FileDescriptor fd, PrintWriter out, String[] args) {
        out.println("shown=" + store.shown().size() + " missing=" + missing.size() + " pending=" + (unmeasured + colorless) + " flickers=" + store.flickers
                + " redraws=" + store.redraws + " scans=" + store.scans + " unreadable=" + unread
                + " lastScanMs=" + scanMillis + " maxScanMs=" + maxScanMillis);
        out.println(book == null ? "not connected" : book.stats());
        for (Label l : new ArrayList<>(store.shown())) out.println("  + " + l.original.replace('\n', ' ') + " => " + l.arabic + " " + l.ink);
        for (String m : missing) out.println("  - " + m.replace('\n', ' '));
    }
}
