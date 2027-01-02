package com.omran.screenar;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.InputType;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;

import java.util.List;

/** شاشة واحدة: تفعيل الخدمة، التشغيل والإيقاف، ملفّ اللغة، وتصحيح الترجمات. */
public final class MainActivity extends Activity {
    private static final int SHOWN_ROWS = 200;
    private final Handler tick = new Handler(Looper.getMainLooper());
    private final Runnable refresh = this::refresh;
    private Book book;
    private TextView status, model, about;
    private Button enable, restricted, download;
    private LinearLayout rows;
    private int rowsHash;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        book = Book.get(this);
        LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        page.setPadding(dp(28), dp(24), dp(28), dp(40));
        ScrollView scroll = new ScrollView(this);
        scroll.setFitsSystemWindows(true);
        scroll.setBackgroundColor(0xFF0F1216);
        scroll.addView(page);
        setContentView(scroll);

        text(page, getString(R.string.app_name), 28, 0xFFFFFFFF);
        status = text(page, "", 18, 0xFFF2C14E);
        enable = button(page, "افتح إعدادات إمكانيّة الوصول", v -> openSettings());
        restricted = button(page, "الزرّ رماديّ وما يتفعّل؟ اسمح بالإعدادات المقيّدة", v -> openAppInfo());
        toggle(page, "الترجمة", "on", true);
        toggle(page, "ترجم كلّ التطبيقات، لا تطبيقات السيارة وحدها", "allApps", false);
        model = text(page, "", 16, 0xFFB8C0CC);
        download = button(page, "نزّل ملفّ اللغة", v -> { book.download(true); refresh(); });
        about = text(page, "", 14, 0xFF7C8796);
        text(page, "ترجمات آليّة — اضغط سطرًا لتصحيحه", 20, 0xFFFFFFFF);
        rows = new LinearLayout(this);
        rows.setOrientation(LinearLayout.VERTICAL);
        page.addView(rows);
    }

    @Override protected void onResume() { super.onResume(); refresh(); }
    @Override protected void onPause() { super.onPause(); tick.removeCallbacks(refresh); }

    private void refresh() {
        boolean on = serviceOn();
        status.setText(on ? "الخدمة مفعّلة" : "الخدمة غير مفعّلة — فعّل «" + getString(R.string.app_name) + "» من إمكانيّة الوصول");
        enable.setVisibility(on ? View.GONE : View.VISIBLE);
        restricted.setVisibility(on ? View.GONE : View.VISIBLE);
        model.setText(book.modelState());
        about.setText("الإصدار " + BuildConfig.VERSION_NAME + (on && !ScreenService.speed.isEmpty() ? " · زمن القراءة " + ScreenService.speed + "\nالقراءة البصريّة " + Eyes.report + ScreenService.coverLog : ""));
        download.setVisibility(book.modelReady() ? View.GONE : View.VISIBLE);
        List<String[]> list = book.rows();
        int hash = 1;
        for (String[] r : list) hash = hash * 31 + (r[0] + r[1] + r[2]).hashCode();
        if (hash != rowsHash) { rowsHash = hash; fill(list); }
        tick.removeCallbacks(refresh);
        tick.postDelayed(refresh, 2000);
    }

    private void fill(List<String[]> list) {
        rows.removeAllViews();
        for (int i = 0; i < Math.min(SHOWN_ROWS, list.size()); i++) {
            String[] r = list.get(i);
            TextView t = text(rows, r[1] + (r[2].equals("u") ? "  ✓" : "") + "\n\u2066" + r[0] + "\u2069", 17, 0xFFE6E9EE);
            t.setBackgroundColor(0xFF1A1F26);
            t.setPadding(dp(16), dp(12), dp(16), dp(12));
            t.setOnClickListener(v -> edit(r));
        }
    }

    private void edit(String[] r) {
        EditText e = new EditText(this);
        e.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        e.setText(r[1]);
        e.setGravity(Gravity.END);
        new AlertDialog.Builder(this).setTitle("\u2066" + r[0] + "\u2069")
                .setMessage(r[0].contains("#") ? "الرمز # مكان الرقم، أبقه كما هو." : null).setView(e)
                .setPositiveButton("حفظ", (d, w) -> {
                    String ar = e.getText().toString();
                    if (!ar.trim().isEmpty() && count(ar) != count(r[0])) {
                        Toast.makeText(this, "عدد رموز # لازم يطابق الأصل", Toast.LENGTH_LONG).show();
                        return;
                    }
                    book.correct(r[0], ar);
                    refresh();
                })
                .setNegativeButton("إلغاء", null).show();
    }

    private static int count(String s) { return s.length() - s.replace("#", "").length(); }

    private boolean serviceOn() {
        String all = Settings.Secure.getString(getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        ComponentName me = new ComponentName(this, ScreenService.class);
        for (String s : TextUtils.split(all == null ? "" : all, ":")) if (me.equals(ComponentName.unflattenFromString(s))) return true;
        return false;
    }

    /** شاشة BYD تضع الصفحة باسم خاصّ بها ولا تعرف الاسم القياسيّ (تبيّن من سيارة المالك، إعدادات 1.7.1.159). */
    private void openSettings() {
        Intent i = new Intent("android.intent.action.BYD_ACCESSIBILITY");
        // في السيارة تطبيقان باسم «Settings» يجيبان هذا الاسم فيُسأل المالك أيّهما: إعدادات شاشة الراكب اسمها com.byd.carsettings.fse،
        // وإعدادات الشاشة الرئيسة الاسم نفسه بلا لاحقة، فالأقصر هو المطلوب.
        String best = null;
        for (android.content.pm.ResolveInfo r : getPackageManager().queryIntentActivities(i, 0)) {
            String pkg = r.activityInfo.packageName;
            if (!pkg.startsWith("com.byd.") || !r.activityInfo.exported || (best != null && best.length() <= pkg.length())) continue;
            best = pkg;
            i.setClassName(pkg, r.activityInfo.name);
        }
        try { startActivity(i); }
        catch (ActivityNotFoundException | SecurityException e) {
            open(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS), "نظام السيارة يخفي هذه الصفحة — صوّر هذه الرسالة وأرسلها");
        }
    }

    private void openAppInfo() {
        Toast.makeText(this, "من ⋮ فوق اختر «السماح بالإعدادات المقيّدة»، ثمّ ارجع وفعّل الخدمة", Toast.LENGTH_LONG).show();
        open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)), "تعذّر فتح معلومات التطبيق");
    }

    private void open(Intent i, String otherwise) {
        try { startActivity(i); }
        catch (ActivityNotFoundException | SecurityException e) { Toast.makeText(this, otherwise, Toast.LENGTH_LONG).show(); }
    }

    private void toggle(LinearLayout page, String label, String key, boolean def) {
        Switch s = new Switch(this);
        s.setText(label);
        s.setTextSize(20);
        s.setTextColor(0xFFE6E9EE);
        s.setMinHeight(dp(64));
        s.setChecked(book.prefs.getBoolean(key, def));
        s.setOnCheckedChangeListener((v, on) -> book.prefs.edit().putBoolean(key, on).apply());
        page.addView(s, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
    }

    private Button button(LinearLayout page, String label, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(label);
        b.setTextSize(18);
        b.setMinHeight(dp(64));
        b.setOnClickListener(l);
        page.addView(b);
        return b;
    }

    private TextView text(LinearLayout page, String s, int size, int color) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        t.setTextDirection(View.TEXT_DIRECTION_RTL);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        p.topMargin = dp(10);
        page.addView(t, p);
        return t;
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
}
