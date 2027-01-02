package com.omran.carpull.core;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;

/** صفحة تنزيل على الواي فاي فقط، برقم سرّيّ في العنوان. عشر محاولات خاطئة تقفلها. */
public final class Web implements AutoCloseable {
    public interface Files {
        String page();
        /** يكتب الحزمة، أو يعيد false إن لم يعرف الاسم. يستدعي begin قبل أوّل بايت. */
        boolean send(String name, Start start) throws IOException;
    }
    public interface Start { OutputStream begin() throws IOException; }

    private final ServerSocket server;
    private final String pin;
    private final Files files;
    private int wrong;

    public Web(InetAddress address, int port, String pin, Files files) throws IOException {
        this.server = new ServerSocket(port, 20, address);
        this.pin = pin;
        this.files = files;
        Thread t = new Thread(this::loop, "web");
        t.setDaemon(true);
        t.start();
    }

    public int port() { return server.getLocalPort(); }
    public boolean open() { return !server.isClosed(); }
    @Override public void close() { try { server.close(); } catch (IOException ignored) { /* مغلق أصلًا */ } }

    private void loop() {
        while (!server.isClosed()) {
            try {
                Socket s = server.accept();
                Thread t = new Thread(() -> serve(s), "download");
                t.setDaemon(true);
                t.start();
            } catch (IOException closed) { /* أُغلق الخادم، أو اتّصال فشل قبل أن يبدأ */ }
        }
    }

    private void serve(Socket s) {
        try (Socket c = s) {
            c.setSoTimeout(15000);
            BufferedReader in = new BufferedReader(new InputStreamReader(c.getInputStream(), StandardCharsets.ISO_8859_1), 4096);
            String line = in.readLine();
            for (String h = line; h != null && !h.isEmpty(); ) h = in.readLine();
            String[] q = line == null ? new String[0] : line.split(" ");
            OutputStream out = c.getOutputStream();
            if (q.length < 2 || !q[0].equals("GET")) { reply(out, "405 Method Not Allowed", "GET only"); return; }
            String[] p = q[1].split("/", 3);
            String code = p.length > 1 ? p[1] : "", name = p.length > 2 ? p[2] : "";
            if (!code.equals(pin)) {
                if (code.matches("\\d+")) synchronized (this) { if (++wrong >= 10) close(); }
                reply(out, "404 Not Found", "<h2 dir=rtl>اكتب العنوان كامل مثل ما هو على شاشة السيارة، مع الرقم اللي في آخره.</h2>");
                return;
            }
            if (name.isEmpty()) { reply(out, "200 OK", files.page()); return; }
            Chunks[] body = new Chunks[1];
            boolean known = files.send(name, () -> {
                out.write(("HTTP/1.1 200 OK\r\nContent-Type: application/zip\r\nContent-Disposition: attachment; filename=\"" + name
                        + "\"\r\nTransfer-Encoding: chunked\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
                return body[0] = new Chunks(out);
            });
            // لا تُكتب علامة النهاية إلّا بعد نجاح كامل، فيعرف المتصفّح أنّ التنزيل المقطوع ناقص.
            if (known) body[0].finish(); else reply(out, "404 Not Found", "?");
        } catch (IOException gone) { /* المتصفّح أغلق أو انقطع الواي فاي: يعيد التنزيل */ }
    }

    private static void reply(OutputStream out, String status, String html) throws IOException {
        byte[] b = ("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'>" + html).getBytes(StandardCharsets.UTF_8);
        out.write(("HTTP/1.1 " + status + "\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: " + b.length
                + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
        out.write(b);
        out.flush();
    }

    private static final class Chunks extends OutputStream {
        private final OutputStream out;
        Chunks(OutputStream out) { this.out = out; }
        @Override public void write(int b) throws IOException { write(new byte[] {(byte) b}, 0, 1); }
        @Override public void write(byte[] b, int off, int len) throws IOException {
            if (len == 0) return;
            out.write((Integer.toHexString(len) + "\r\n").getBytes(StandardCharsets.US_ASCII));
            out.write(b, off, len);
            out.write('\r'); out.write('\n');
        }
        void finish() throws IOException { out.write("0\r\n\r\n".getBytes(StandardCharsets.US_ASCII)); out.flush(); }
    }
}
