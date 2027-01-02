package com.omran.carpull;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Point;
import android.hardware.display.DisplayManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.storage.StorageManager;
import android.os.storage.StorageVolume;
import android.provider.DocumentsContract;
import android.util.Log;
import android.view.Display;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

import com.omran.carpull.core.Item;
import com.omran.carpull.core.Pack;
import com.omran.carpull.core.Scan;
import com.omran.carpull.core.Shelf;
import com.omran.carpull.core.Web;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.FileReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

/** ينسخ كلّ ملفّ تسمح السيارة بقراءته إلى فلاشة أو إلى جهاز على الواي فاي. لا يغيّر ولا يحذف شيئًا في السيارة. */
public final class MainActivity extends Activity {
    private static final String TAG = "CarPull";
    private static final long PART = 3_500_000_000L;   // FAT32 يقف عند 4 غيغا للملفّ

    private TextView summary, status;
    private Button usb, wifi, stop;
    private ProgressBar bar;
    private volatile Map<String, Scan> found = new LinkedHashMap<>();
    private volatile String info = "";
    private volatile boolean stopped, busy;
    private int displays;
    private Web web;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        int pad = dp(28);
        box.setPadding(pad, pad, pad, pad);
        text(box, 30, "ملفات السيارة");
        summary = text(box, 20, "أقرأ ملفات السيارة… دقيقة أو دقيقتين.");
        usb = button(box, "انسخ إلى فلاشة USB", v -> pickUsb());
        wifi = button(box, "انسخ إلى الكمبيوتر بالواي فاي", v -> startWifi());
        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(1000);
        bar.setVisibility(View.GONE);
        box.addView(bar, new LinearLayout.LayoutParams(-1, dp(28)));
        status = text(box, 22, "");
        status.setTextIsSelectable(true);
        stop = button(box, "إيقاف", v -> halt());
        stop.setVisibility(View.GONE);
        ScrollView scroll = new ScrollView(this);
        scroll.addView(box);
        scroll.setFitsSystemWindows(true);
        setContentView(scroll);
        ready(false);
        List<String> ask = new ArrayList<>(List.of(Manifest.permission.READ_EXTERNAL_STORAGE, Manifest.permission.WRITE_EXTERNAL_STORAGE));
        try { getPackageManager().getPermissionInfo(LIST_APPS, 0); ask.add(LIST_APPS); }
        catch (PackageManager.NameNotFoundException usual) { /* أندرويد العاديّ لا يعرف هذا الإذن ولا يحتاجه */ }
        ask.removeIf(x -> checkSelfPermission(x) == PackageManager.PERMISSION_GRANTED);
        if (ask.isEmpty()) scan(); else requestPermissions(ask.toArray(new String[0]), 1);
    }

    /** إذن صينيّ: بعض الأنظمة تعيد قائمة تطبيقات فارغة بدونه. */
    private static final String LIST_APPS = "com.android.permission.GET_INSTALLED_APPS";

    /** شاشة ليوبارد أعادت صفرًا من القائمة المعتادة، فنسأل بأكثر من طريق معلن ونجمع ما يُجاب. */
    private List<ApplicationInfo> installed(PackageManager pm) {
        Map<String, ApplicationInfo> all = new java.util.TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        for (ApplicationInfo a : pm.getInstalledApplications(PackageManager.MATCH_DISABLED_COMPONENTS)) all.put(a.packageName, a);
        int list = all.size();
        for (android.content.pm.ResolveInfo i : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), PackageManager.MATCH_ALL))
            all.putIfAbsent(i.activityInfo.packageName, i.activityInfo.applicationInfo);
        int launcher = all.size(), byUid = 0, user = android.os.Process.myUid() / 100000 * 100000;
        for (int u = 1000; u < 20000; u = u == 1100 ? 10000 : u + 1) {
            String[] names = pm.getPackagesForUid(user + u);
            if (names != null) for (String n : names) {
                byUid++;
                if (!all.containsKey(n)) try { all.put(n, pm.getApplicationInfo(n, 0)); }
                catch (PackageManager.NameNotFoundException hidden) { Log.i(TAG, "hidden " + n); }
            }
        }
        how = "list=" + list + " launcher=" + launcher + " uid=" + byUid + " all=" + all.size();
        Log.i(TAG, "apps " + how);
        return new ArrayList<>(all.values());
    }

    private String how = "";

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) { scan(); }

    @Override protected void onDestroy() {
        halt();
        super.onDestroy();
    }

    // ---------- القراءة ----------

    private void scan() {
        new Thread(() -> {
            Map<String, Scan> all = new LinkedHashMap<>();
            Set<String> taken = new HashSet<>();
            Scan apps = new Scan();
            int count = 0;
            PackageManager pm = getPackageManager();
            List<ApplicationInfo> list = installed(pm);
            StringBuilder names = new StringBuilder();
            for (ApplicationInfo a : list) {
                count++;
                names.append(a.packageName).append("  |  ").append(pm.getApplicationLabel(a)).append("  |  ").append(a.sourceDir).append("\r\n");
                List<String> paths = new ArrayList<>();
                if (a.sourceDir != null) paths.add(a.sourceDir);
                if (a.splitSourceDirs != null) Collections.addAll(paths, a.splitSourceDirs);
                for (String path : paths) {
                    File f = new File(path);
                    if (taken.add(path)) apps.items.add(new Item(f, a.packageName + "/" + f.getName()));
                }
            }
            all.put("apps", apps.sort());

            Scan system = new Scan();
            for (String r : systemRoots()) system.walk(new File(r), taken);
            all.put("system", system);

            File main = Environment.getExternalStorageDirectory();
            all.put("storage", new Scan().walk(main, taken));
            int n = 0;
            for (StorageVolume v : volumes()) all.put("card-" + (++n), new Scan().walk(v.getDirectory(), taken));

            info = carInfo(names);
            found = all;
            long bytes = 0;
            int files = 0;
            for (Scan s : all.values()) { bytes += s.bytes(); files += s.items.size(); }
            boolean allowed = checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
            String t = "التطبيقات: " + count + "\nكل الملفات: " + files + "  (" + size(bytes) + ")"
                    + "\nالشاشات على هذا النظام: " + displays
                    + (count > 0 ? "" : "\nالسيارة ما عطتني قائمة التطبيقات، فالتطبيقات اللي ركّبتها أنت ناقصة.")
                    + (allowed ? "" : "\nما وافقت على إذن الملفات، فملفات الذاكرة ناقصة. سكّر البرنامج وافتحه ووافق.");
            Log.i(TAG, "scan apps=" + count + " files=" + files + " bytes=" + bytes + " displays=" + displays + " sets=" + all.keySet());
            runOnUiThread(() -> { summary.setText(t); ready(true); });
        }, "scan").start();
    }

    /** أقسام النظام: المعروفة، وما ثُبّت على الجذر من أقسام الشركة. */
    private static Set<String> systemRoots() {
        Set<String> roots = new TreeSet<>(List.of("/system", "/system_ext", "/product", "/vendor", "/odm", "/oem"));
        try (BufferedReader in = new BufferedReader(new FileReader("/proc/self/mounts"))) {
            for (String l; (l = in.readLine()) != null; ) {
                String[] m = l.split(" ");
                if (m.length > 2 && m[2].matches("ext4|erofs|f2fs|squashfs|overlay") && m[1].matches("/[^/]+")
                        && !m[1].matches("/(data|cache|metadata|apex|mnt|storage|config|dev|postinstall)")) roots.add(m[1]);
            }
        } catch (IOException e) { Log.w(TAG, "mounts", e); }
        roots.removeIf(r -> !new File(r).isDirectory());
        return roots;
    }

    private List<StorageVolume> volumes() {
        List<StorageVolume> out = new ArrayList<>();
        for (StorageVolume v : getSystemService(StorageManager.class).getStorageVolumes())
            if (!v.isPrimary() && v.getDirectory() != null) out.add(v);
        return out;
    }

    private String carInfo(StringBuilder apps) {
        StringBuilder s = new StringBuilder();
        s.append(Build.MANUFACTURER).append(' ').append(Build.MODEL).append("  Android ").append(Build.VERSION.RELEASE).append("  ").append(Build.DISPLAY).append("\r\n\r\nDISPLAYS\r\n");
        Display[] ds = getSystemService(DisplayManager.class).getDisplays();
        displays = ds.length;
        for (Display d : ds) {
            Point p = new Point();
            d.getRealSize(p);
            s.append(d.getDisplayId()).append("  ").append(d.getName()).append("  ").append(p.x).append('x').append(p.y).append("\r\n");
        }
        s.append("\r\nAPPS  ").append(how).append("\r\n").append(apps).append("\r\nPROPERTIES\r\n");
        try (BufferedReader in = new BufferedReader(new InputStreamReader(new ProcessBuilder("getprop").redirectErrorStream(true).start().getInputStream()))) {
            for (String l; (l = in.readLine()) != null; ) s.append(l).append("\r\n");
        } catch (IOException e) { s.append(e); }
        return s.toString();
    }

    // ---------- الفلاشة ----------

    private void pickUsb() {
        List<StorageVolume> v = volumes();
        if (v.isEmpty()) { status.setText("ما أشوف فلاشة. ركّب فلاشة USB في السيارة واضغط الزر مرة ثانية. أو استخدم الواي فاي."); return; }
        if (v.size() == 1) { useUsb(v.get(0)); return; }
        String[] names = new String[v.size()];
        for (int i = 0; i < names.length; i++) names[i] = v.get(i).getDescription(this);
        new AlertDialog.Builder(this).setTitle("أي فلاشة؟").setItems(names, (d, i) -> useUsb(v.get(i))).show();
    }

    private void useUsb(StorageVolume v) {
        File dir = new File(v.getDirectory(), "car-files");
        File probe = new File(dir, ".try");
        try {
            if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("mkdir " + dir);
            new FileOutputStream(probe).close();
            probe.delete();
            copy(v.getDirectory(), name -> new FileOutputStream(new File(dir, name)));
        } catch (IOException denied) {
            Log.i(TAG, "usb needs the picker: " + denied);
            usbRoot = v.getDirectory();
            try { startActivityForResult(v.createOpenDocumentTreeIntent(), 2); }
            catch (RuntimeException none) { noUsb(); }
        }
    }

    private File usbRoot;

    private void noUsb() { status.setText("السيارة ما تسمح لي أكتب على الفلاشة. استخدم زر الواي فاي."); }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        if (code != 2) return;
        if (result != RESULT_OK || data == null || data.getData() == null) { noUsb(); return; }
        Uri tree = data.getData();
        Uri root = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
        copy(usbRoot, name -> {
            Uri f = DocumentsContract.createDocument(getContentResolver(), root, "application/zip", name);
            OutputStream o = f == null ? null : getContentResolver().openOutputStream(f);
            if (o == null) throw new IOException("create " + name);
            return o;
        });
    }

    private interface Disk { OutputStream create(String name) throws IOException; }

    private void copy(File target, Disk disk) {
        begin();
        new Thread(() -> {
            List<String> report = new ArrayList<>();
            int copied = 0, missed = 0;
            try {
                long total = 0;
                Map<String, Scan> sets = new LinkedHashMap<>(found);
                // لا تُنسخ الفلاشة على نفسها
                sets.values().removeIf(s -> !s.items.isEmpty() && s.items.get(0).file.getPath().startsWith(target.getPath() + "/"));
                for (Scan s : sets.values()) total += s.bytes();
                long before = 0;
                for (Map.Entry<String, Scan> e : sets.entrySet()) {
                    Scan s = e.getValue();
                    if (s.items.isEmpty()) continue;
                    Pack p = new Pack();
                    p.write(s, info, part -> disk.create(e.getKey() + (part == 1 ? "" : "-" + part) + ".zip"), PART, watch(before, total));
                    before += s.bytes();
                    copied += p.copied;
                    missed += p.missed.size();
                }
                end("خلص ✔  انسخ " + copied + " ملف إلى الفلاشة.\nمقفول من النظام: " + missed + " (أساميها في 00-not-copied.txt داخل كل ملف ZIP).", copied, missed);
            } catch (IOException | RuntimeException e) {
                Log.w(TAG, "copy", e);
                String why = String.valueOf(e.getMessage());
                end(stopped ? "وقّفته. الملفات اللي على الفلاشة ناقصة." : why.contains("ENOSPC") ? "الفلاشة امتلت. تحتاج فلاشة أكبر." : "انقطع النسخ: " + why, -1, missed);
            }
        }, "copy").start();
    }

    // ---------- الواي فاي ----------

    private void startWifi() {
        InetAddress at = address();
        if (at == null) { status.setText("السيارة مب على واي فاي. وصّلها بنفس واي فاي الكمبيوتر أو الهاتف واضغط الزر مرة ثانية."); return; }
        String pin = String.valueOf(100000 + new SecureRandom().nextInt(900000));
        try {
            Shelf shelf = new Shelf(found, Shelf.PART);
            web = new Web(at, 8080, pin, new Web.Files() {
                @Override public String page() { return shelf.page(pin); }
                @Override public boolean send(String name, Web.Start start) throws IOException {
                    Scan s = shelf.files.get(name);
                    if (s == null) return false;
                    Pack p = new Pack();
                    OutputStream out = start.begin();
                    try {
                        p.write(s, info, part -> new java.io.FilterOutputStream(out) {
                            @Override public void write(byte[] b, int off, int len) throws IOException { out.write(b, off, len); }
                            @Override public void close() throws IOException { out.flush(); }   // الإنهاء عند الخادم
                        }, 0, watch(0, s.bytes()));
                    } catch (IOException | RuntimeException e) {
                        say("انقطع تنزيل " + name + ". اضغط عليه مرة ثانية في الصفحة.");
                        throw e;
                    }
                    Log.i(TAG, "sent " + name + " copied=" + p.copied + " missed=" + p.missed.size());
                    say("تم ✔  " + name + ": " + p.copied + " ملف. مقفول من النظام: " + p.missed.size());
                    return true;
                }
            });
        } catch (IOException e) { status.setText("ما قدرت أفتح صفحة الواي فاي: " + e.getMessage()); return; }
        begin();
        url = "http://" + at.getHostAddress() + ":" + web.port() + "/" + pin;
        Log.i(TAG, "url " + url);
        bar.setVisibility(View.GONE);
        status.setText(waiting());
    }

    private String url = "";

    private String waiting() { return "باقي خطوة في الكمبيوتر، وبدونها ما ينسحب شي:\nافتح كروم في الكمبيوتر (نفس الواي فاي) واكتب هذا العنوان:\n\n\u200E" + url + "\n\nواضغط «نزّل الكل». وخلّ هالشاشة مفتوحة والسيارة شغّالة لين يخلص."; }

    private void say(String s) { runOnUiThread(() -> { if (busy) status.setText(waiting() + "\n\n" + s); }); }

    /** عنوان الواي فاي أوّلًا؛ لا نفتح الصفحة على شبكة الجوّال ولا على كلّ الواجهات. */
    private static InetAddress address() {
        InetAddress other = null;
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback()) continue;
                String name = n.getName().toLowerCase(Locale.ROOT);
                for (InetAddress a : Collections.list(n.getInetAddresses())) {
                    if (!(a instanceof Inet4Address) || !a.isSiteLocalAddress()) continue;
                    if (name.startsWith("wlan") || name.startsWith("ap") || name.startsWith("swlan") || name.startsWith("softap")) return a;
                    if (name.startsWith("eth")) other = a;
                }
            }
        } catch (IOException e) { Log.w(TAG, "address", e); }
        return other;
    }

    // ---------- الحالة ----------

    private Pack.Watch watch(long before, long total) {
        return new Pack.Watch() {
            long last;
            @Override public boolean stop() { return stopped; }
            @Override public void on(long bytes, int files, String name) {
                long now = System.currentTimeMillis();
                if (now - last < 300) return;
                last = now;
                long done = before + bytes;
                runOnUiThread(() -> {
                    if (!busy) return;
                    bar.setVisibility(View.VISIBLE);
                    bar.setProgress(total == 0 ? 0 : (int) (done * 1000 / total));
                    if (web == null) status.setText("أنسخ… " + size(done) + " من " + size(total) + "\n\u200E" + name);
                });
            }
        };
    }

    private void begin() {
        stopped = false;
        busy = true;
        ready(false);
        stop.setVisibility(View.VISIBLE);
        bar.setProgress(0);
        bar.setVisibility(View.VISIBLE);
        startForegroundService(new Intent(this, KeepAlive.class));
    }

    private void end(String message, int copied, int missed) {
        Log.i(TAG, "end copied=" + copied + " missed=" + missed);
        runOnUiThread(() -> { idle(); status.setText(message); });
    }

    private void idle() {
        busy = false;
        stop.setVisibility(View.GONE);
        bar.setVisibility(View.GONE);
        ready(true);
        stopService(new Intent(this, KeepAlive.class));
    }

    private void halt() {
        stopped = true;
        if (web != null) {
            web.close();
            web = null;
            idle();
            status.setText("سكّرت صفحة الواي فاي.");
        }
    }

    private void ready(boolean on) { usb.setEnabled(on); wifi.setEnabled(on); }

    private TextView text(LinearLayout box, int sp, String s) {
        TextView t = new TextView(this);
        t.setTextSize(sp);
        t.setTextColor(Color.WHITE);
        t.setTextDirection(View.TEXT_DIRECTION_RTL);
        t.setPadding(0, dp(8), 0, dp(8));
        t.setText(s);
        box.addView(t);
        return t;
    }

    private Button button(LinearLayout box, String s, View.OnClickListener l) {
        Button b = new Button(this);
        b.setTextSize(22);
        b.setText(s);
        b.setOnClickListener(l);
        b.setMinHeight(dp(72));
        box.addView(b, new LinearLayout.LayoutParams(-1, -2));
        return b;
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private static String size(long b) { return Shelf.size(b); }
}
