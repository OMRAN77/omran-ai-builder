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
