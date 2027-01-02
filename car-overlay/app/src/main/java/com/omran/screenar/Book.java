package com.omran.screenar;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.util.AtomicFile;
import android.util.Log;

import com.google.android.gms.tasks.Task;
import com.google.mlkit.common.model.DownloadConditions;
import com.google.mlkit.nl.translate.TranslateLanguage;
import com.google.mlkit.nl.translate.Translation;
import com.google.mlkit.nl.translate.Translator;
import com.google.mlkit.nl.translate.TranslatorOptions;
import com.omran.screenar.core.Glossary;
import com.omran.screenar.core.TextRules;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * كلّ ما يعرفه التطبيق من ترجمات، بالترتيب: تصحيح المالك ← القاموس ← ترجمة آليّة محفوظة ← ترجمة آليّة جديدة داخل الجهاز.
 * الترجمة الآليّة تُحفظ على القرص: النصّ الذي ظهر مرّة يظهر عربيًّا فورًا بعدها، ولو بلا إنترنت.
 */
final class Book {
    static final String TAG = "ScreenAr";
    private static Book one;

    static synchronized Book get(Context c) {
        if (one == null) one = new Book(c.getApplicationContext());
        return one;
    }

    final SharedPreferences prefs;
    private final Context app;
    private final Glossary user = new Glossary(), builtin = new Glossary(), machine = new Glossary();
    /** ما حُفظ على القرص بنصّه الأصليّ: تصحيحات المالك، وناتج الآلة. */
    private final Map<String, String> userRows = new LinkedHashMap<>(), machineRows = new LinkedHashMap<>();
    private final Set<String> asked = new HashSet<>(), refused = new HashSet<>();
    private final Map<String, Boolean> waiting = new LinkedHashMap<>();
    private final Engine english = new Engine(TranslateLanguage.ENGLISH, "الترجمة من الإنجليزيّة"), chinese = new Engine(TranslateLanguage.CHINESE, "الترجمة من الصينيّة");
    Runnable onNew = () -> {};

    private Book(Context c) {
        app = c;
        prefs = c.getSharedPreferences("settings", Context.MODE_PRIVATE);
        // إعدادات BYD أوّلًا ثمّ العامّ: إن تكرّر المصطلح فاز العامّ الذي يطابق مصطلحات السيّارات.
        for (String name : new String[]{"byd-settings.tsv", "glossary.tsv", "chinese.tsv"}) {
            try (InputStream in = c.getAssets().open(name)) {
                builtin.load(read(in));
            } catch (IOException e) {
                throw new IllegalStateException(name, e);
            }
        }
        loadRows("user.tsv", userRows, user);
        loadRows("machine.tsv", machineRows, machine);
    }

    boolean on() { return prefs.getBoolean("on", true); }
    boolean allApps() { return prefs.getBoolean("allApps", false); }
    boolean modelReady() { return english.ready && chinese.ready; }

    /** شاشة أسماء ناس (هاتف، جهات اتّصال): القاموس وحده. المترجم يجعل «AB Sweets» حلوياتٍ عربيّة فلا يُعرف صاحب الرقم. */
    synchronized String plain(String en) {
        String ar = user.find(en);
        return ar != null ? ar : builtin.exact(en);
    }

    /** العربيّة إن عُرفت، وإلّا null ويُطلب من المترجم الآليّ. keep=false: نصّ خاصّ (إشعار) لا يُكتب على القرص. */
    synchronized String translate(String en, boolean keep) {
        String ar = user.find(en);
        if (ar != null) return ar;
        // اسم تطبيق ركّبه المالك اسم علم: «Telegram» لا «برقيّة». العامّ منه («Maps») من القاموس.
        // والمكتوب بالصينيّة يُترجم كغيره: تركه كما هو لا يُفهم.
        boolean zh = TextRules.isChinese(en);
        if (!zh && names.contains(Glossary.key(en))) return builtin.exact(en);
        ar = builtin.find(en);
        if (ar != null) return ar;
        if (TextRules.keepAsIs(en)) return null;
        if (!zh && readNames() && names.contains(Glossary.key(en))) return null;
        ar = machine.find(en);
        if (ar != null) return ar;
        String k = Glossary.key(en) + (Glossary.hasNumber(en) ? en : "");
        if (!refused.contains(k) && asked.add(k)) { waiting.put(en, keep); pump(); }
        return null;
    }

    /** ما نعرفه عن نصّ قُرئ من الصورة، بلا طلب ترجمة جديدة: القراءة البصريّة قد تخطئ، وعلى الخرائط أسماء شوارع. */
    synchronized String known(String en) {
        String ar = user.find(en);
        if (ar != null) return ar;
        readNames();
        if (names.contains(Glossary.key(en))) return null;
        ar = builtin.find(en);
        return ar != null ? ar : TextRules.keepAsIs(en) ? null : machine.exact(en);
    }

    synchronized boolean keeps(String en) { return TextRules.keepAsIs(en) || (!TextRules.isChinese(en) && names.contains(Glossary.key(en))); }

    private final java.util.Set<String> names = new java.util.HashSet<>();
    private long namesRead;

    /** أسماء التطبيقات المركّبة فوق النظام. تُقرأ عند أوّل نصّ مجهول، ثمّ كلّ نصف دقيقة على الأكثر (تطبيق جديد). */
    private boolean readNames() {
        long now = android.os.SystemClock.elapsedRealtime();
        if (namesRead != 0 && now - namesRead < 30_000) return false;
        namesRead = now;
        android.content.pm.PackageManager pm = app.getPackageManager();
        android.content.Intent home = new android.content.Intent(android.content.Intent.ACTION_MAIN).addCategory(android.content.Intent.CATEGORY_LAUNCHER);
        for (android.content.pm.ResolveInfo r : pm.queryIntentActivities(home, 0)) {
            int f = r.activityInfo.applicationInfo.flags;
            if ((f & (android.content.pm.ApplicationInfo.FLAG_SYSTEM | android.content.pm.ApplicationInfo.FLAG_UPDATED_SYSTEM_APP)) == 0)
                names.add(Glossary.key(String.valueOf(r.loadLabel(pm))));
        }
        return true;
    }

    /** مترجم آليّ للغة واحدة، بملفّه وحالته: تعثّر الصينيّ لا يوقف الإنجليزيّ. */
    private final class Engine {
        final String from, name;
        Translator client;
        volatile boolean ready, downloading;
        long lastTry;
        volatile String error;

        Engine(String from, String name) { this.from = from; this.name = name; }

        void download(boolean force) {
            long now = System.currentTimeMillis();
            if (ready || downloading || (!force && now - lastTry < 60_000)) return;
            lastTry = now;
            downloading = true;
            error = null;
            if (client == null) client = Translation.getClient(new TranslatorOptions.Builder()
                    .setSourceLanguage(from).setTargetLanguage(TranslateLanguage.ARABIC).build());
            Task<Void> t = client.downloadModelIfNeeded(new DownloadConditions.Builder().build());
            t.addOnSuccessListener(Runnable::run, v -> {
                synchronized (Book.this) { ready = true; downloading = false; }
                Log.i(TAG, "model ready: " + from);
                pump();
            }).addOnFailureListener(Runnable::run, e -> {
                synchronized (Book.this) { downloading = false; error = String.valueOf(e.getMessage()); }
                Log.w(TAG, "model " + from + ": " + e);
            });
        }

        String state() { return name + ": " + (ready ? "جاهزة" : downloading ? "ينزّل ملفّها (نحو 30 ميغا، مرّة واحدة)…" : "ملفّها لم ينزل بعد" + (error == null ? "" : " — " + error)); }
    }

    /** يُستدعى عند كلّ نصّ جديد: يترجم ما جهز ملفّه، ويبدأ تنزيل الناقص أو يعيد محاولته كلّ دقيقة. */
    synchronized void pump() {
        for (Map.Entry<String, Boolean> e : new ArrayList<>(new LinkedHashMap<>(waiting).entrySet())) {
            String src = e.getKey();
            Engine engine = TextRules.isChinese(src) ? chinese : english;
            if (!engine.ready) { engine.download(false); continue; }
            waiting.remove(src);
            engine.client.translate(TextRules.forMachine(src))
                    .addOnSuccessListener(Runnable::run, ar -> learned(src, ar, e.getValue()))
                    .addOnFailureListener(Runnable::run, x -> { Log.w(TAG, "translate: " + x); forget(src); });
        }
    }

    synchronized void download(boolean force) { english.download(force); chinese.download(force); }

    String modelState() {
        if (modelReady()) return "الترجمة الآليّة جاهزة وتعمل بلا إنترنت (إنجليزيّ وصينيّ)";
        return english.state() + "\n" + chinese.state()
                + (english.downloading || chinese.downloading ? "" : "\nوصّل السيارة بالإنترنت واضغط «نزّل». القاموس يعمل بدونها.");
    }

    private synchronized void forget(String en) { asked.remove(Glossary.key(en) + (Glossary.hasNumber(en) ? en : "")); }

    private void learned(String en, String ar, boolean keep) {
        ar = ar == null ? "" : ar.trim();
        synchronized (this) {
            String k = Glossary.key(en) + (Glossary.hasNumber(en) ? en : "");
            asked.remove(k);
            if (!TextRules.hasArabic(ar)) { refused.add(k); return; }
            ar = TextRules.keepNames(en, ar);
            String tpl = ar == null ? null : Glossary.template(en, ar);
            // رقم ضاع أو انقلب في الترجمة: رقم خطأ في سيارة أسوأ من نصّ إنجليزيّ.
            if (tpl == null) { refused.add(k); return; }
            machine.put(en, tpl);
            if (keep) { machineRows.put(Glossary.key(en), tpl); save("machine.tsv", machineRows); }
        }
        onNew.run();
    }

    /** تصحيح المالك؛ فارغ = الرجوع إلى الترجمة السابقة. */
    synchronized void correct(String enKey, String ar) {
        if (ar.trim().isEmpty()) { userRows.remove(enKey); user.remove(enKey); }
        else { userRows.put(enKey, ar.trim()); user.put(enKey, ar.trim()); }
        save("user.tsv", userRows);
        onNew.run();
    }

    /** للشاشة: كلّ ما تُرجم آليًّا أو صُحّح، الأحدث أوّلًا. */
    synchronized List<String[]> rows() {
        Map<String, String> all = new LinkedHashMap<>(machineRows);
        for (Map.Entry<String, String> e : userRows.entrySet()) { all.remove(e.getKey()); all.put(e.getKey(), e.getValue()); }
        List<String[]> out = new ArrayList<>();
        for (Map.Entry<String, String> e : all.entrySet())
            out.add(0, new String[]{e.getKey(), e.getValue(), userRows.containsKey(e.getKey()) ? "u" : "m"});
        return out;
    }

    synchronized String stats() {
        return "builtin=" + builtin.size() + " machine=" + machineRows.size() + " user=" + userRows.size()
                + " waiting=" + waiting.size() + " model=" + english.ready + " chinese=" + chinese.ready + " error=" + english.error + "/" + chinese.error;
    }

    // ── القرص
    private final Map<String, Runnable> pendingSave = new HashMap<>();
    private final Handler disk = newHandler();

    private static Handler newHandler() {
        android.os.HandlerThread t = new android.os.HandlerThread("book");
        t.start();
        return new Handler(t.getLooper());
    }

    private void loadRows(String name, Map<String, String> rows, Glossary g) {
        File f = new File(app.getFilesDir(), name);
        if (!f.exists()) return;
        try {
            for (String line : new String(new AtomicFile(f).readFully(), StandardCharsets.UTF_8).split("\n")) {
                int tab = line.indexOf('\t');
                if (tab <= 0) continue;
                // «تقرير استخدام الإعلانات» محفوظة من نسخة سابقة: تُنسى فتُترجم من جديد.
                if (rows == machineRows && !line.substring(tab + 1).equals(TextRules.keepNames(line.substring(0, tab), line.substring(tab + 1)))) continue;
                rows.put(line.substring(0, tab), line.substring(tab + 1));
                g.put(line.substring(0, tab), line.substring(tab + 1));
            }
        } catch (IOException e) {
            Log.w(TAG, name + ": " + e);
        }
    }

    private void save(String name, Map<String, String> rows) {
        StringBuilder sb = new StringBuilder();
        for (Map.Entry<String, String> e : rows.entrySet())
            sb.append(e.getKey()).append('\t').append(e.getValue().replaceAll("[\\t\\n\\r]+", " ")).append('\n');
        byte[] bytes = sb.toString().getBytes(StandardCharsets.UTF_8);
        Runnable old = pendingSave.remove(name);
        if (old != null) disk.removeCallbacks(old);
        Runnable r = () -> {
            AtomicFile f = new AtomicFile(new File(app.getFilesDir(), name));
            FileOutputStream out = null;
            try { out = f.startWrite(); out.write(bytes); f.finishWrite(out); }
            catch (IOException e) { Log.w(TAG, name + ": " + e); if (out != null) f.failWrite(out); }
        };
        pendingSave.put(name, r);
        disk.postDelayed(r, 800);
    }

    private static String read(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] b = new byte[8192];
        for (int n; (n = in.read(b)) > 0;) out.write(b, 0, n);
        return out.toString("UTF-8");
    }
}
