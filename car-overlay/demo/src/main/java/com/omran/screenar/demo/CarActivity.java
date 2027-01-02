package com.omran.screenar.demo;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.BaseAdapter;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.Switch;
import android.widget.TextView;

/**
 * شاشة إعدادات سيارة وهميّة: قائمة تعيد استعمال صفوفها، رقم يتغيّر مرّتين في الثانية، وقائمة تعيد بناء نفسها كلّ ثانية
 * (أسوأ حالة للوميض)، ونصوص بعضها في القاموس وبعضها للترجمة الآليّة وبعضها عربيّ أصلًا. ‎--es do dialog|page‎ يبدّل المشهد.
 */
public final class CarActivity extends Activity {
    static final String[][] ROWS = {
            {"Lane Keeping Assist", "Warning and assist"}, {"Blind Spot Detection", "On"}, {"إضاءة الترحيب", "تشغيل"},
            {"Energy recovery", "Standard"}, {"Child presence detection", "Sends an alert if a child is left in the car"},
            {"Speed limit warning", "Off"}, {"Auto hold", "On"}, {"Tire pressure", "36 psi"}, {"Ambient lighting", "Dynamic"},
            {"Charging limit", "80%"}, {"Mirror folding", "Automatic"}, {"Hill descent control", "Off"}, {"Steering mode", "Comfort"},
            {"Wiper maintenance mode", "Off"}, {"Seat ventilation", "Level 2"}, {"Sentry mode", "Off"}, {"Trailer mode", "Off"},
            {"Window lock", "Off"}, {"Traffic sign recognition", "On"}, {"Software version", "1.7.1"},
            {"Remember the last used air outlet direction", "Applies the next time the vehicle starts"}};
    static final String[] NAV = {"Vehicle", "Driving assistance", "Lights", "Doors and windows", "Display", "Sound", "System"};
    private final Handler h = new Handler(Looper.getMainLooper());
    private TextView clock, taps;
    private BaseAdapter adapter;
    private int n, clicks;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout root = new LinearLayout(this);
        root.setBackgroundColor(0xFF12161D);
        root.setFitsSystemWindows(true);
        setContentView(root);
        LinearLayout nav = new LinearLayout(this);
        nav.setOrientation(LinearLayout.VERTICAL);
        nav.setBackgroundColor(0xFF1C2430);
        root.addView(nav, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 3));
        for (int i = 0; i < NAV.length; i++) {
            TextView t = text(NAV[i], 18, i == 1 ? 0xFF4FD1C5 : 0xFFD5DAE1);
            t.setId(R.id.nav);
            t.setSelected(i == 1);
            t.setPadding(24, 22, 24, 22);
            nav.addView(t);
        }
        LinearLayout body = new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);
        root.addView(body, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 7));
        LinearLayout top = new LinearLayout(this);
        TextView title = text("Driving assistance", 24, 0xFFFFFFFF);
        title.setPadding(24, 16, 24, 16);
        top.addView(title, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        taps = text("Taps 0", 14, 0xFF8FA0B5);
        taps.setId(R.id.taps);
        top.addView(taps);
        clock = text("", 14, 0xFF8FA0B5);
        clock.setPadding(24, 0, 24, 0);
        top.addView(clock);
        body.addView(top);
        ListView list = new ListView(this);
        adapter = new BaseAdapter() {
            @Override public int getCount() { return ROWS.length * 3; }
            @Override public Object getItem(int i) { return i; }
            @Override public long getItemId(int i) { return i; }
            @Override public View getView(int i, View v, ViewGroup g) { return row(i, v); }
        };
        list.setAdapter(adapter);
        logMoves(list, () -> list.getChildCount() == 0 ? 0 : list.getChildAt(0).getTop() - list.getFirstVisiblePosition() * (list.getChildAt(0).getHeight() + list.getDividerHeight()));
        body.addView(list);
        h.post(new Runnable() {
            @Override public void run() {
                clock.setText("Outside temperature " + (20 + n++ % 15) + " °C");
                if (n % 2 == 0) adapter.notifyDataSetChanged();
                h.postDelayed(this, 500);
            }
        });
        act(getIntent());
    }

    /** كلّ لمسة وصلت إلى التطبيق، لا نقرات القائمة: ListView يتجاهل نقرة تجدّدت بياناته بين نزولها ورفعها. */
    @Override public boolean dispatchTouchEvent(android.view.MotionEvent e) {
        if (e.getActionMasked() == android.view.MotionEvent.ACTION_UP && taps != null) taps.setText("Taps " + ++clicks);
        return super.dispatchTouchEvent(e);
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); act(i); }

    private void act(Intent i) {
        String what = i.getStringExtra("do");
        if (camera != null) { getWindowManager().removeViewImmediate(camera); camera = null; }
        if ("camera".equals(what) || "glass".equals(what)) { camera("camera".equals(what)); return; }
        if ("dialog".equals(what)) {
            new AlertDialog.Builder(this).setTitle("Restore factory settings")
                    .setMessage("All personal data on this device will be erased. This action cannot be undone.")
                    .setPositiveButton("Confirm", null).setNegativeButton("Cancel", null).show();
        } else if ("icons".equals(what)) {
            // قائمة تطبيقات السيارة: الاسم والأيقونة عنصر واحد، والصفّ الأخير ظهرت أيقونته واختفى اسمه
            LinearLayout all = new LinearLayout(this);
            all.setOrientation(LinearLayout.VERTICAL);
            all.setBackgroundColor(0xFF12161D);
            android.widget.ScrollView box = new android.widget.ScrollView(this);
            LinearLayout grid = new LinearLayout(this);
            grid.setOrientation(LinearLayout.VERTICAL);
            box.addView(grid);
            String[][] rows = {{"Camera", "Demo car", "Telegram"}, {"Music", "File manager", "Smart Charging"}, {"Photos", "Maps", "Drive Mode"}};
            for (String[] names : rows) {
                LinearLayout row = new LinearLayout(this);
                for (String name : names) {
                    TextView t = text(name, 16, 0xFFFFFFFF);
                    t.setGravity(Gravity.CENTER_HORIZONTAL);
                    android.graphics.drawable.GradientDrawable icon = new android.graphics.drawable.GradientDrawable();
                    icon.setColor(0xFF3D6FE0);
                    icon.setCornerRadius(24);
                    icon.setSize(120, 120);
                    t.setCompoundDrawablesWithIntrinsicBounds(null, icon, null, null);
                    row.addView(t, new LinearLayout.LayoutParams(0, 200, 1));
                }
                grid.addView(row);
            }
            all.addView(box, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 515));
            setContentView(all);
        } else if ("silent".equals(what)) {
            // قائمة مرسومة بيد صاحبها: تتحرّك مع الإصبع ولا تُبلّغ أندرويد بشيء
            LinearLayout all = new LinearLayout(this);
            all.setOrientation(LinearLayout.VERTICAL);
            all.setBackgroundColor(0xFF12161D);
            TextView title = text("Language and Time", 24, 0xFFFFFFFF);
            title.setId(R.id.nav);
            all.addView(title);
            LinearLayout in = new LinearLayout(this);
            in.setOrientation(LinearLayout.VERTICAL);
            android.widget.FrameLayout box = new android.widget.FrameLayout(this) {
                float from, was;
                @Override public void notifySubtreeAccessibilityStateChanged(View c, View s, int t) { /* صامتة عمدًا */ }
                @Override public boolean onInterceptTouchEvent(android.view.MotionEvent e) { return true; }
                @Override public boolean onTouchEvent(android.view.MotionEvent e) {
                    if (e.getActionMasked() == android.view.MotionEvent.ACTION_DOWN) { from = e.getY(); was = in.getTranslationY(); }
                    else in.setTranslationY(Math.max(-900, Math.min(0, was + e.getY() - from)));
                    return true;
                }
            };
            for (String[] d : ROWS) {
                TextView t = text(d[0], 20, 0xFFF2F4F7);
                t.setId(R.id.title);
                t.setPadding(24, 20, 24, 20);
                in.addView(t, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, 90));
            }
            box.addView(in, new android.widget.FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ROWS.length * 90));
            all.addView(box, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
            setContentView(all);
            logMoves(box, () -> (int) in.getTranslationY());
        } else if ("over".equals(what)) {
            // صفحة صينيّة فُتحت فوق خريطة بقي زرّها تحتها في النافذة نفسها
            android.widget.FrameLayout all = new android.widget.FrameLayout(this);
            TextView below = text("Feedback", 16, 0xFF16181C);
            below.setBackgroundColor(0xFFDDE6EE);
            all.addView(below, place(300, 400));
            View page = new View(this);
            page.setBackgroundColor(0xFFC8D6E5);
            all.addView(page);
            TextView button = text("绑定绑定", 16, 0xFFFFFFFF);
            button.setBackgroundColor(0xFF1E3FD8);
            all.addView(button, place(320, 405));
            TextView tab = text("Driver assistance", 16, 0xFF16181C);
            all.addView(tab, place(300, 100));
            setContentView(all);
        } else if ("chinese".equals(what)) {
            // صفحة إعدادات الملاحة في السيارة: صينيّة، وتحتها في النافذة نفسها خريطة بقي زرّها بين سطرين منها لا تحت أيّ نصّ
            android.widget.FrameLayout all = new android.widget.FrameLayout(this);
            TextView below = text("Feedback", 16, 0xFF16181C);
            below.setBackgroundColor(0xFFDDE6EE);
            all.addView(below, place(1000, 430));
            android.widget.ScrollView page = new android.widget.ScrollView(this);
            page.setBackgroundColor(0xFF12161D);
            page.setFillViewport(true);
            LinearLayout in = new LinearLayout(this);
            in.setOrientation(LinearLayout.VERTICAL);
            String[][] rows = {{"导航模式", "Driver assistance"}, {"路线偏好"}, {"智能推荐", "躲避拥堵", "不走高速", "高速优先"}, {"少收费", "速度最快", "大路优先"}, {"避开限行"},
                    {"开启后避开限行道路"}, {"导航播报"}, {"详细播报", "简洁播报"}, {"前方桥上有两只大象"}, {"家", "公司", "设置", "路况", "更多"}, {"剩余12公里"}, {"绑定后，与您华为账号相关的搜索、收藏和导航记录将会被同步至高德账号"}};
            for (String[] names : rows) {
                LinearLayout row = new LinearLayout(this);
                for (String name : names) {
                    TextView t = text(name, 18, 0xFFF2F4F7);
                    t.setPadding(18, 12, 18, 12);
                    t.setBackgroundColor(names.length > 1 ? 0xFF3A4454 : 0);
                    LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                    p.setMargins(12, 8, 12, 8);
                    row.addView(t, p);
                }
                in.addView(row);
            }
            page.addView(in);
            all.addView(page);
            setContentView(all);
        } else if ("float".equals(what)) {
            // فقاعات المساعد الصوتيّ: تسبح ولا تقف أبدًا، وتحتها زرّ ثابت
            android.widget.FrameLayout all = new android.widget.FrameLayout(this);
            all.setBackgroundColor(0xFFCFE0F2);
            String[] names = {"Enable Music", "Enable Karaoke", "Tell stories"};
            TextView[] bubbles = new TextView[names.length];
            for (int k = 0; k < names.length; k++) {
                bubbles[k] = text(names[k], 18, 0xFF16181C);
                bubbles[k].setBackgroundColor(0xFFE8F1FA);
                bubbles[k].setPadding(40, 20, 40, 20);
                all.addView(bubbles[k], place(300 + k * 420, 250 + k * 120));
            }
            all.addView(text("About", 18, 0xFF16181C), place(300, 800));
            setContentView(all);
            h.post(new Runnable() {
                @Override public void run() {
                    
                    double t = android.os.SystemClock.uptimeMillis() / 1000.0;
                    for (int k = 0; k < bubbles.length; k++) { bubbles[k].setTranslationX((float) (14 * Math.sin(t * 1.1 + k * 2))); bubbles[k].setTranslationY((float) (10 * Math.cos(t * 1.3 + k))); }
                    if (bubbles[0].getRootView() == getWindow().getDecorView()) h.postDelayed(this, 50);
                }
            });
        } else if ("painted".equals(what)) {
            // كتابة رسمها التطبيق بيده فوق سماء متدرّجة: يراها المالك ولا يعرفها أندرويد. وبعد حين يتبدّل سطر منها بلا خبر.
            android.widget.FrameLayout all = new android.widget.FrameLayout(this);
            all.setBackground(new android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.TL_BR, new int[]{0xFF0B3F8F, 0xFF7FB2E6, 0xFF0A1C3C}));
            all.addView(text("Suspension Adjustment", 22, 0xFFFFFFFF), place(300, 120));
            // الخيار المختار في صفحة قيادة السيارة: رماديّ باهت على أبيض
            TextView chosen = text("Standard", 18, 0xFFB9BEC6);
            chosen.setBackgroundColor(0xFFE6ECF0);
            chosen.setPadding(40, 14, 40, 14);
            all.addView(chosen, place(1500, 120));
            String[] lines = {"Reference height", "Play children's stories", "Discharge capacity: 5 h, discharge", "limits 10%", "Every Day", "Sunset Boulevard"};
            View drawn = new View(this) {
                final android.graphics.Paint ink = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
                { setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO); }
                @Override protected void onDraw(android.graphics.Canvas c) {
                    ink.setColor(0xFFFFFFFF);
                    ink.setTextSize(33);
                    for (int k = 0; k < lines.length; k++) c.drawText(lines[k], k % 2 == 0 && k != 2 ? 300 : k < 2 ? 1100 : 820, k < 2 ? 330 : k == 2 ? 480 : k == 3 ? 520 : 680 + (k - 4) * 130, ink);
                }
            };
            all.addView(drawn);
            setContentView(all);
            if (i.getBooleanExtra("banner", false)) {
                // إشعار السيارة: نافذة لا تُلمس فلا يذكرها أندرويد، يغطّي التبويب ثمّ يزول بلا خبر
                View b = new View(this);
                b.setBackgroundColor(0xFF20262E);
                b.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
                h.postDelayed(() -> all.getOverlay().add(b), 6000);
                b.layout(200, 90, 1100, 200);
                h.postDelayed(() -> all.getOverlay().remove(b), 16000);
            }
            if (i.getBooleanExtra("change", false)) h.postDelayed(() -> { lines[0] = "Roll angle"; drawn.invalidate(); }, 12000);
        } else if ("arabic".equals(what)) {
            LinearLayout all = new LinearLayout(this);
            all.setBackgroundColor(0xFF12161D);
            all.addView(text("الإعدادات", 30, 0xFFFFFFFF));
            setContentView(all);
        }
    }

    /** يكتب موضع القائمة في كلّ إطار تحرّكت فيه، ليقارنه الاختبار بموضع الترجمة في الإطار نفسه. */
    private void logMoves(View v, java.util.function.IntSupplier at) {
        int[] last = {0};
        v.getViewTreeObserver().addOnPreDrawListener(() -> {
            if (at.getAsInt() == last[0]) return true;
            last[0] = at.getAsInt();
            android.util.Log.i("DemoMove", "pos " + android.view.animation.AnimationUtils.currentAnimationTimeMillis() + " " + last[0]);
            StringBuilder b = new StringBuilder();
            rows(v, v, b);
            android.util.Log.i("DemoMove", "rows " + android.view.animation.AnimationUtils.currentAnimationTimeMillis() + " " + b);
            return true;
        });
    }

    /** كلّ عنوان إنجليزيّ ظاهر كاملًا في القائمة ومكانه. */
    private static void rows(View v, View list, StringBuilder b) {
        if (v.getId() == R.id.title) {
            String s = ((TextView) v).getText().toString();
            int[] at = new int[2], top = new int[2];
            v.getLocationOnScreen(at);
            list.getLocationOnScreen(top);
            if (s.charAt(0) < 128 && at[1] >= top[1] && at[1] + v.getHeight() <= top[1] + list.getHeight()) b.append(s).append('=').append(at[1]).append(';');
        } else if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) rows(((ViewGroup) v).getChildAt(i), list, b);
    }

    private View row(int i, View old) {
        LinearLayout r = (LinearLayout) old;
        if (r == null) {
            r = new LinearLayout(this);
            r.setGravity(Gravity.CENTER_VERTICAL);
            r.setPadding(24, 14, 24, 14);
            LinearLayout two = new LinearLayout(this);
            two.setOrientation(LinearLayout.VERTICAL);
            TextView t = text("", 18, 0xFFF2F4F7), s = text("", 14, 0xFF8FA0B5);
            t.setId(R.id.title);
            s.setId(R.id.summary);
            two.addView(t);
            two.addView(s);
            r.addView(two, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
            Switch w = new Switch(this);
            w.setFocusable(false);
            w.setClickable(false);
            r.addView(w);
        }
        String[] d = ROWS[i % ROWS.length];
        ((TextView) r.findViewById(R.id.title)).setText(d[0]);
        ((TextView) r.findViewById(R.id.summary)).setText(d[1]);
        return r;
    }

    private View camera;

    /** كاميرا السيارة: نافذة تملأ الشاشة ولا يُلمس منها إلّا زرّها، فيقول أندرويد إنّ الصفحة التي تحتها ظاهرة. glass: مثلها لكنّها شفّافة. */
    private void camera(boolean picture) {
        long from = android.os.SystemClock.uptimeMillis();
        android.widget.FrameLayout all = new android.widget.FrameLayout(this) {
            final android.graphics.Paint p = new android.graphics.Paint();
            @Override protected void dispatchDraw(android.graphics.Canvas c) {
                if (picture) {
                    boolean lit = android.os.SystemClock.uptimeMillis() - from > 500;   // تفتح رماديّة ثمّ تضيء
                    c.drawColor(0xFF7A7F84);
                    java.util.Random r = new java.util.Random(3);
                    for (int y = 0; lit && y < getHeight(); y += 30) for (int x = 0; x < getWidth(); x += 40) {
                        int v = 50 + r.nextInt(190);
                        p.setColor(0xFF000000 | v << 16 | v << 8 | v);
                        c.drawRect(x, y, x + 40, y + 30, p);
                    }
                    if (!lit) postInvalidateDelayed(520);
                }
                super.dispatchDraw(c);
            }
        };
        TextView t = text(picture ? "Front view" : "Free drive", 20, 0xFFFFFFFF);
        t.setBackgroundColor(0xFF101418);
        all.addView(t, place(900, 500));
        android.view.WindowManager.LayoutParams p = new android.view.WindowManager.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT,
                android.view.WindowManager.LayoutParams.TYPE_APPLICATION_PANEL, android.view.WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE, android.graphics.PixelFormat.TRANSLUCENT);
        p.token = getWindow().getDecorView().getWindowToken();
        all.addOnAttachStateChangeListener(new View.OnAttachStateChangeListener() {
            @Override public void onViewAttachedToWindow(View v) { v.post(() -> { if (v.getRootSurfaceControl() != null) v.getRootSurfaceControl().setTouchableRegion(new android.graphics.Region(900, 500, 1200, 560)); }); }
            @Override public void onViewDetachedFromWindow(View v) { }
        });
        camera = all;
        h.post(() -> getWindowManager().addView(all, p));
    }

    private static android.widget.FrameLayout.LayoutParams place(int x, int y) {
        android.widget.FrameLayout.LayoutParams p = new android.widget.FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        p.leftMargin = x;
        p.topMargin = y;
        return p;
    }

    private TextView text(String s, int size, int color) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        return t;
    }
}
