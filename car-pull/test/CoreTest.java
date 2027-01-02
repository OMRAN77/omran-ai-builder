import com.omran.carpull.core.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.zip.*;

/** المنطق الخالص بلا أندرويد: القراءة، الحزمة، الأجزاء، وصفحة الواي فاي. */
public class CoreTest {
    static int n;
    static void ok(boolean c, String m) { if (!c) throw new AssertionError(m); n++; }
    static Pack.Watch go = new Pack.Watch() { public void on(long b, int f, String s) { } public boolean stop() { return false; } };

    static Map<String, byte[]> unzip(byte[] z) throws IOException {
        Map<String, byte[]> m = new LinkedHashMap<>();
        try (ZipInputStream in = new ZipInputStream(new ByteArrayInputStream(z), StandardCharsets.UTF_8)) {
            for (ZipEntry e; (e = in.getNextEntry()) != null; ) m.put(e.getName(), in.readAllBytes());
        }
        return m;
    }

    public static void main(String[] a) throws Exception {
        Path root = Files.createTempDirectory("car");
        Random r = new Random(1);
        String[] names = {"b.txt", "A.txt", "sub/خريطة السيارة.pdf", "sub/12:30?.jpg", "sub/12_30_.JPG", "sub/a & b 50% (x)!^.txt", "sub/deep/c.apk"};
        for (String s : names) { Path p = root.resolve(s); Files.createDirectories(p.getParent()); byte[] b = new byte[3000]; r.nextBytes(b); Files.write(p, b); }
        Files.createSymbolicLink(root.resolve("link"), root);          // حلقة لا تُتبع
        Files.createFile(root.resolve("empty"));
        Scan s = new Scan().walk(root.toFile(), new HashSet<>(List.of(root.resolve("b.txt").toString())));
        ok(s.items.size() == names.length, "count " + s.items.size());
        ok(s.items.get(0).name.endsWith("/A.txt"), "A-Z: " + s.items.get(0).name);
        s.items.add(new Item(root.resolve("gone.bin").toFile(), "gone.bin"));   // ملفّ لا يُفتح
        ok(new Scan().walk(new File("/no/such"), Set.of()).locked.size() == 1, "locked dir is reported");

        ByteArrayOutputStream one = new ByteArrayOutputStream();
        Pack p = new Pack();
        p.write(s, "INFO", part -> one, 0, go);
        Map<String, byte[]> z = unzip(one.toByteArray());
        ok(p.copied == names.length && p.missed.size() == 1, "copied " + p.copied + " missed " + p.missed);
        ok(z.size() == names.length + 3, "entries " + z.keySet());
        Set<String> lower = new HashSet<>();
        for (String k : z.keySet()) { ok(!k.matches(".*[:*?\"<>|\\\\].*"), "windows name " + k); ok(lower.add(k.toLowerCase()), "case clash " + k); }
        String pre = root.toString().substring(1) + "/";
        ok(Arrays.equals(z.get(pre + "sub/خريطة السيارة.pdf"), Files.readAllBytes(root.resolve("sub/خريطة السيارة.pdf"))), "arabic bytes");
        ok(Arrays.equals(z.get(pre + "sub/12_30_.jpg"), Files.readAllBytes(root.resolve("sub/12:30?.jpg"))), "cleaned name bytes");
        ok(new String(z.get("00-not-copied.txt"), StandardCharsets.UTF_8).contains("gone.bin"), "missed list");
        ok(new String(z.get("00-index.csv"), StandardCharsets.UTF_8).contains("\"gone.bin\",0,NO"), "index says NO");

        List<ByteArrayOutputStream> parts = new ArrayList<>();
        Pack q = new Pack();
        q.write(s, "INFO", part -> { ok(part == parts.size() + 1, "part order"); parts.add(new ByteArrayOutputStream()); return parts.get(part - 1); }, 7000, go);
        ok(parts.size() >= 3, "parts " + parts.size());
        int got = 0;
        for (ByteArrayOutputStream x : parts) got += unzip(x.toByteArray()).size();
        ok(got == names.length + 3 && q.copied == names.length, "all parts hold everything once: " + got);

        Map<String, Scan> sets = new LinkedHashMap<>();
        sets.put("apps", new Scan()); sets.put("storage", s);
        Shelf shelf = new Shelf(sets, 7000);
        ok(shelf.files.keySet().iterator().next().equals("storage-01.zip") && shelf.files.size() == 3, "shelf " + shelf.files.keySet());
        int held = 0;
        for (Scan x : shelf.files.values()) { held += x.items.size(); ok(x.bytes() <= 7000, "part too big"); }
        ok(held == s.items.size(), "nothing lost between parts");
        ok(new Shelf(sets, 100).files.size() >= names.length, "a file above the limit gets its own part");
        ok(new Shelf(sets, Shelf.PART).files.keySet().equals(Set.of("storage.zip")), "one part has no number");
        ok(shelf.page("123").contains("href='/123/storage-02.zip'") && shelf.page("123").contains("جزء 2"), "page links");

        boolean threw = false;
        try { new Pack().write(s, "", part -> new OutputStream() { public void write(int b) throws IOException { throw new IOException("ENOSPC"); } }, 0, go); } catch (IOException e) { threw = e.getMessage().contains("ENOSPC"); }
        ok(threw, "a full disk is an error, not a skipped file");

        boolean[] broken = {false};
        Web w = new Web(InetAddress.getLoopbackAddress(), 0, "483920", new Web.Files() {
            public String page() { return "<a href=x>قائمة</a>"; }
            public boolean send(String name, Web.Start st) throws IOException {
                if (!name.equals("apps.zip")) return false;
                OutputStream o = st.begin();
                if (broken[0]) { o.write(new byte[5000]); throw new IOException("cut"); }
                new Pack().write(s, "INFO", part -> new FilterOutputStream(o) { public void write(byte[] b, int f, int l) throws IOException { out.write(b, f, l); } public void close() { } }, 0, go);
                return true;
            }
        });
        String base = "http://127.0.0.1:" + w.port() + "/";
        ok(new String(get(base + "483920"), StandardCharsets.UTF_8).contains("قائمة"), "page");
        ok(unzip(get(base + "483920/apps.zip")).size() == names.length + 3, "zip over http");
        ok(get(base + "483920/../../etc/passwd") == null && get(base + "483920/x.zip") == null, "unknown names");
        broken[0] = true;
        boolean cut = false;
        try { get(base + "483920/apps.zip"); } catch (IOException e) { cut = true; }
        ok(cut, "a cut download must fail in the browser, not look complete");
        ok(get(base) == null && w.open(), "no code");
        for (int i = 0; i < 10; i++) ok(get(base + (100000 + i)) == null, "wrong code");
        Thread.sleep(200);
        ok(!w.open(), "ten wrong codes close the page");
        System.out.println("core OK " + n);
    }

    static byte[] get(String u) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection(Proxy.NO_PROXY);
        if (c.getResponseCode() != 200) return null;
        try (InputStream in = c.getInputStream()) { return in.readAllBytes(); }
    }
}
