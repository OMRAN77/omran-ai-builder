package com.omran.carpull.core;

import java.io.BufferedOutputStream;
import java.io.FileInputStream;
import java.io.FilterOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/** يكتب الملفّات حزمة ZIP، أو أجزاء إن كان للجزء حدّ (فلاشة FAT32 لا تقبل ملفًّا فوق 4 غيغا). */
public final class Pack {
    public interface Target { OutputStream open(int part) throws IOException; }
    public interface Watch { void on(long bytesDone, int filesDone, String name); boolean stop(); }

    public int copied;
    public final List<String> missed = new ArrayList<>();

    private static final class Count extends FilterOutputStream {
        long n;
        Count(OutputStream o) { super(o); }
        @Override public void write(int b) throws IOException { out.write(b); n++; }
        @Override public void write(byte[] b, int off, int len) throws IOException { out.write(b, off, len); n += len; }
    }

    public void write(Scan scan, String info, Target target, long maxPart, Watch watch) throws IOException {
        missed.addAll(scan.locked);
        Set<String> names = new HashSet<>();
        StringBuilder index = new StringBuilder("\uFEFFName,Bytes,Copied,CarPath\r\n");
        byte[] buf = new byte[1 << 16];
        int part = 1, seen = 0;
        long done = 0;
        Count count = new Count(new BufferedOutputStream(target.open(part), 1 << 18));
        ZipOutputStream zip = new ZipOutputStream(count, StandardCharsets.UTF_8);
        try {
            for (Item it : scan.items) {
                if (watch.stop()) throw new IOException("stopped");
                boolean ok = false;
                if (maxPart > 0 && it.size > maxPart) {
                    missed.add(it.file.getPath() + "   (أكبر من حدّ الفلاشة، خذه بالواي فاي)");
                } else {
                    try (FileInputStream in = open(it)) {
                        if (in != null) {
                            if (maxPart > 0 && count.n > 0 && count.n + it.size > maxPart) {
                                zip.close();
                                count = new Count(new BufferedOutputStream(target.open(++part), 1 << 18));
                                zip = new ZipOutputStream(count, StandardCharsets.UTF_8);
                            }
                            zip.setLevel(packed(it.name) ? 0 : 1);
                            ZipEntry e = new ZipEntry(unique(it.name, names));
                            e.setTime(it.file.lastModified());
                            zip.putNextEntry(e);
                            ok = true;
                            for (;;) {
                                int n;
                                // خطأ القراءة يخصّ ملفًّا واحدًا؛ خطأ الكتابة (انقطاع، فلاشة ممتلئة) يوقف الكلّ.
                                try { n = in.read(buf); } catch (IOException bad) { ok = false; missed.add(it.file.getPath() + "   (انقطع أثناء القراءة)"); break; }
                                if (n < 0) break;
                                if (watch.stop()) throw new IOException("stopped");
                                zip.write(buf, 0, n);
                                done += n;
                                watch.on(done, seen, it.name);
                            }
                            zip.closeEntry();
                        } else {
                            missed.add(it.file.getPath());
                        }
                    }
                }
                seen++;
                if (ok) copied++;
                index.append(csv(it.file.getName())).append(',').append(it.size).append(ok ? ",yes," : ",NO,").append(csv(it.file.getPath())).append("\r\n");
                watch.on(done, seen, it.name);
            }
            text(zip, "00-index.csv", index.toString());
            text(zip, "00-not-copied.txt", String.join("\r\n", missed));
            text(zip, "00-car-info.txt", info);
            zip.close();
        } catch (IOException | RuntimeException e) {
            try { count.close(); } catch (IOException ignored) { /* الخطأ الأصليّ هو المهمّ */ }
            throw e;
        }
    }

    private static FileInputStream open(Item it) {
        try { return new FileInputStream(it.file); } catch (IOException denied) { return null; }
    }

    private static void text(ZipOutputStream zip, String name, String s) throws IOException {
        zip.setLevel(1);
        zip.putNextEntry(new ZipEntry(name));
        zip.write(s.getBytes(StandardCharsets.UTF_8));
        zip.closeEntry();
    }

    private static String csv(String s) { return '"' + s.replace("\"", "\"\"") + '"'; }

    /** المحارف التي يرفضها ويندوز تصير _، ولا يتكرّر اسم حتّى لو اختلف بحالة الحرف فقط. */
    static String unique(String name, Set<String> used) {
        String n = name.replaceAll("[:*?\"<>|\\\\\\p{Cntrl}]", "_");
        String t = n;
        for (int i = 2; !used.add(t.toLowerCase(Locale.ROOT)); i++) {
            int dot = n.lastIndexOf('.'), slash = n.lastIndexOf('/');
            t = dot > slash + 1 ? n.substring(0, dot) + "~" + i + n.substring(dot) : n + "~" + i;
        }
        return t;
    }

    private static boolean packed(String n) {
        return n.toLowerCase(Locale.ROOT).matches(".*\\.(apk|apex|capex|jar|zip|gz|xz|jpg|jpeg|png|webp|mp3|m4a|ogg|mp4|mkv|ts|mov|7z|rar)");
    }
}
