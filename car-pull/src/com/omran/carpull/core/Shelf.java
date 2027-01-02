package com.omran.carpull.core;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/** ما يُعرض على صفحة التنزيل: كلّ مجموعة أجزاء تحت ٢ غيغا، فلا يضيع كلّ شيء إن انقطع الواي فاي، ويقبلها تيليجرام. */
public final class Shelf {
    public static final long PART = 1_900_000_000L;
    public final Map<String, Scan> files = new LinkedHashMap<>();

    public Shelf(Map<String, Scan> sets, long max) {
        for (Map.Entry<String, Scan> e : sets.entrySet()) {
            Scan all = e.getValue();
            if (all.items.isEmpty()) continue;
            java.util.List<Scan> parts = new java.util.ArrayList<>();
            Scan now = null;
            long n = 0;
            for (Item i : all.items) {
                if (now == null || n > 0 && n + i.size > max) { parts.add(now = new Scan()); n = 0; }
                now.items.add(i);
                n += i.size;
            }
            parts.get(0).locked.addAll(all.locked);
            for (int p = 0; p < parts.size(); p++)
                files.put(e.getKey() + (parts.size() == 1 ? "" : String.format(Locale.US, "-%02d", p + 1)) + ".zip", parts.get(p));
        }
    }

    public String page(String code) {
        long total = 0;
        for (Scan s : files.values()) total += s.bytes();
        StringBuilder h = new StringBuilder("<title>ملفات السيارة</title><style>body{font:20px sans-serif;max-width:680px;margin:28px auto;padding:0 16px}"
                + "a,button{display:block;width:100%;box-sizing:border-box;padding:16px;margin:10px 0;border:0;border-radius:12px;background:#0e7c66;color:#fff;font:inherit;text-align:right;text-decoration:none;cursor:pointer}"
                + "button{background:#111;text-align:center;font-weight:bold}a.done{background:#7a8a86}</style><body dir=rtl><h1>ملفات السيارة</h1><p>")
                .append(files.size()).append(" ملف ZIP، المجموع ").append(size(total))
                .append(". تحتاج مساحة فاضية مثلها في جهازك.</p><button id=all>نزّل الكل</button><p>إذا سألك المتصفّح عن تنزيل عدّة ملفات، اضغط سماح. وإذا انقطع جزء، اضغط عليه وحده مرة ثانية.</p>");
        for (Map.Entry<String, Scan> e : files.entrySet())
            h.append("<a download href='/").append(code).append('/').append(e.getKey()).append("'>").append(label(e.getKey())).append(" — ")
                    .append(e.getValue().items.size()).append(" ملف، ").append(size(e.getValue().bytes())).append("</a>");
        // متصفّحات الحاسوب تفتح ستّ وصلات للخادم وتصفّ الباقي، فالضغط المتتابع يكفي.
        return h.append("<script>const l=[...document.querySelectorAll('a')];l.forEach(a=>a.onclick=()=>a.className='done');"
                + "document.getElementById('all').onclick=()=>l.forEach((a,i)=>setTimeout(()=>a.click(),i*1200))</script>").toString();
    }

    private static String label(String name) {
        String k = name.substring(0, name.length() - 4), part = "";
        if (k.matches(".*-\\d\\d")) { part = "، جزء " + Integer.parseInt(k.substring(k.length() - 2)); k = k.substring(0, k.length() - 3); }
        return (k.equals("apps") ? "التطبيقات" : k.equals("system") ? "ملفات النظام" : k.equals("storage") ? "ذاكرة السيارة" : "فلاشة أو كرت " + k.substring(5)) + part;
    }

    public static String size(long b) {
        return b >= 1_000_000_000L ? String.format(Locale.US, "%.1f غيغا", b / 1e9) : String.format(Locale.US, "%.0f ميغا", Math.ceil(b / 1e6));
    }
}
