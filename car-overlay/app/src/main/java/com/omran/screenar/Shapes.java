package com.omran.screenar;

import android.content.Context;
import android.os.Handler;
import android.util.AtomicFile;
import android.util.DisplayMetrics;
import android.util.Log;

import com.omran.screenar.core.Box;
import com.omran.screenar.core.Ground;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/**
 * مقاس كلّ سطر ولونه وخلفيّته، محفوظة على القرص: كانت تُنسى مع كلّ تشغيل للسيارة، فتبقى كلّ صفحة إنجليزيّة ثانية حتّى تُقاس من جديد.
 * لا يُحفظ نصّ: المفتاح بصمة رقميّة له. خيط القراءة وحده.
 */
final class Shapes {
    static final class Ink { Box rel; int lines; float size; }

    private static final int FORMAT = 1, SAVE_MS = 8000, MOST = 4000;
    private final Context app;
    private final Handler work;
    private final AtomicFile file;
    private final Map<String, Ink> inks;
    private final Map<String, int[]> styles;
    private final Map<String, Ground> grounds;
    private final Map<Long, Ink> oldInks = new HashMap<>();
    private final Map<Long, int[]> oldStyles = new HashMap<>();
    private final Map<Long, Ground> oldGrounds = new HashMap<>();
    private final String skip;
    private boolean waiting;

    /** @param skip مفاتيح تبدأ به لا تُحفظ (الإشعارات). */
    Shapes(Context c, Handler work, String skip, Map<String, Ink> inks, Map<String, int[]> styles, Map<String, Ground> grounds) {
        app = c.getApplicationContext();
        this.work = work; this.skip = skip; this.inks = inks; this.styles = styles; this.grounds = grounds;
        file = new AtomicFile(new File(app.getFilesDir(), "shapes.bin"));
        load();
    }

    Ink ink(String key) { return oldInks.isEmpty() ? null : oldInks.get(print(key)); }
    int[] style(String key) { return oldStyles.isEmpty() ? null : oldStyles.get(print(key)); }
    Ground ground(String key) { return oldGrounds.isEmpty() ? null : oldGrounds.get(print(key)); }

    /** لون محفوظ كذّبته الصورة. */
    void drop(String style, String spot) { oldStyles.remove(print(style)); oldGrounds.remove(print(spot)); }

    /** شاشة بمقاس أو كثافة أخرى: المحفوظ لا يصلح لها. */
    void forget() { oldInks.clear(); oldStyles.clear(); oldGrounds.clear(); }

    void changed() {
        if (waiting) return;
        waiting = true;
        work.postDelayed(() -> { waiting = false; save(); }, SAVE_MS);
    }

    private String screen() {
        DisplayMetrics m = app.getResources().getDisplayMetrics();
        return FORMAT + "/" + BuildConfig.VERSION_CODE + "/" + m.densityDpi + "/" + m.widthPixels + "x" + m.heightPixels;
    }

    private static long print(String s) {
        long h = 0xcbf29ce484222325L;
        for (int i = 0; i < s.length(); i++) h = (h ^ s.charAt(i)) * 0x100000001b3L;
        return h;
    }

    private <V> Map<Long, V> merge(Map<Long, V> old, Map<String, V> now) {
        for (Map.Entry<String, V> e : now.entrySet()) if (!e.getKey().startsWith(skip)) old.put(print(e.getKey()), e.getValue());
        if (old.size() > MOST) { old.clear(); for (Map.Entry<String, V> e : now.entrySet()) if (!e.getKey().startsWith(skip)) old.put(print(e.getKey()), e.getValue()); }
        return old;
    }

    private void save() {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (DataOutputStream o = new DataOutputStream(bytes)) {
            o.writeUTF(screen());
            Map<Long, Ink> a = merge(oldInks, inks);
            o.writeInt(a.size());
            for (Map.Entry<Long, Ink> e : a.entrySet()) {
                Ink k = e.getValue();
                o.writeLong(e.getKey()); o.writeInt(k.lines); o.writeFloat(k.size); o.writeBoolean(k.rel != null);
                if (k.rel != null) { o.writeInt(k.rel.l); o.writeInt(k.rel.t); o.writeInt(k.rel.r); o.writeInt(k.rel.b); }
            }
            Map<Long, int[]> b = merge(oldStyles, styles);
            o.writeInt(b.size());
            for (Map.Entry<Long, int[]> e : b.entrySet()) { o.writeLong(e.getKey()); o.writeInt(e.getValue()[0]); o.writeInt(e.getValue()[1]); }
            Map<Long, Ground> g = merge(oldGrounds, grounds);
            o.writeInt(g.size());
            for (Map.Entry<Long, Ground> e : g.entrySet()) {
                Ground x = e.getValue();
                o.writeLong(e.getKey()); o.writeInt(x.background); o.writeInt(x.color); o.writeBoolean(x.wide); o.writeBoolean(x.patch != null);
                if (x.patch != null) for (int c : x.patch) o.writeInt(c);
            }
        } catch (IOException e) {
            Log.w(Book.TAG, "shapes: " + e);
            return;
        }
        FileOutputStream out = null;
        try { out = file.startWrite(); out.write(bytes.toByteArray()); file.finishWrite(out); }
        catch (IOException e) { Log.w(Book.TAG, "shapes: " + e); if (out != null) file.failWrite(out); }
    }

    private void load() {
        if (!file.getBaseFile().exists()) return;
        try (DataInputStream i = new DataInputStream(new ByteArrayInputStream(file.readFully()))) {
            if (!i.readUTF().equals(screen())) return;
            for (int n = i.readInt(); n > 0; n--) {
                long key = i.readLong();
                Ink k = new Ink();
                k.lines = i.readInt(); k.size = i.readFloat();
                if (i.readBoolean()) k.rel = new Box(i.readInt(), i.readInt(), i.readInt(), i.readInt());
                oldInks.put(key, k);
            }
            for (int n = i.readInt(); n > 0; n--) oldStyles.put(i.readLong(), new int[]{i.readInt(), i.readInt()});
            for (int n = i.readInt(); n > 0; n--) {
                long key = i.readLong();
                int bg = i.readInt(), fg = i.readInt();
                boolean wide = i.readBoolean();
                int[] p = i.readBoolean() ? new int[Ground.COLS * Ground.ROWS] : null;
                for (int k = 0; p != null && k < p.length; k++) p[k] = i.readInt();
                oldGrounds.put(key, new Ground(bg, fg, p, wide));
            }
        } catch (IOException e) {
            Log.w(Book.TAG, "shapes: " + e);
            forget();   // ملفّ تالف: نبدأ من جديد
        }
    }
}
