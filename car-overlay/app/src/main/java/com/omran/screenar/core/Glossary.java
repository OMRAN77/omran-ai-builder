package com.omran.screenar.core;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * قاموس «إنجليزيّ ← عربيّ». الأرقام قوالب: «Level 3» يطابق «level #» فلا تُترجم كلّ درجة حرارة من جديد
 * (ترجمة جديدة لكلّ رقم = وميض كلّ ثانية).
 */
public final class Glossary {
    private static final Pattern NUM = Pattern.compile("[0-9]+(?:[.,:][0-9]+)*");
    private static final Pattern SPLIT = Pattern.compile("\\s*(?:\\n|: | · | • | \\| | - | – | / |, )\\s*");

    private final Map<String, String> map = new HashMap<>();

    public synchronized void put(String en, String ar) { map.put(key(en), ar); }
    public synchronized void remove(String en) { map.remove(key(en)); }
    public synchronized int size() { return map.size(); }

    /** سطر لكلّ زوج: إنجليزيّ، جدولة، عربيّ. السطر الذي يبدأ بـ## تعليق. */
    public void load(String tsv) {
        for (String line : tsv.split("\\r?\\n")) {
            int tab = line.indexOf('\t');
            if (tab <= 0 || line.startsWith("##")) continue;
            put(line.substring(0, tab), line.substring(tab + 1).trim());
        }
    }

    public static String key(String s) {
        String k = s.replace('\u00A0', ' ').replace('\u2019', '\'').replaceAll("\\s+", " ").trim().toLowerCase(Locale.ROOT);
        k = NUM.matcher(k).replaceAll("#");
        return k.replaceAll("\\s*(?:\\.{1,3}|…|:|!)$", "");
    }

    /** الجملة كاملة، ثمّ أجزاؤها إن عُرفت كلّها («Bluetooth: Off»). نصف ترجمة أسوأ من لا شيء فلا تُعاد. */
    public String find(String s) {
        String whole = lookup(s);
        if (whole != null) return whole;
        Matcher m = SPLIT.matcher(s.trim());
        List<String> out = new ArrayList<>();
        int from = 0;
        String src = s.trim();
        boolean any = false;
        while (m.find()) {
            String p = part(src.substring(from, m.start()));
            if (p == null) return null;
            if (!p.equals(src.substring(from, m.start()))) any = true;
            out.add(p);
            out.add(m.group().equals(", ") ? "، " : m.group());
            from = m.end();
        }
        if (from == 0) return null;
        String last = part(src.substring(from));
        if (last == null) return null;
        if (!last.equals(src.substring(from))) any = true;
        out.add(last);
        return any ? String.join("", out) : null;
    }

    private String part(String p) {
        if (p.isEmpty()) return p;
        String t = lookup(p);
        if (t != null) return t;
        return !TextRules.isEnglish(p) || TextRules.keepAsIs(p) ? p : null;
    }

    private synchronized String lookup(String s) {
        String ar = map.get(key(s));
        if (ar == null) return null;
        if (ar.indexOf('#') >= 0) {
            Matcher m = NUM.matcher(s);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < ar.length(); i++) {
                if (ar.charAt(i) == '#') { if (!m.find()) return null; sb.append(m.group()); }
                else sb.append(ar.charAt(i));
            }
            ar = sb.toString();
        }
        String t = s.trim();
        if (t.endsWith(":")) ar += ":";
        else if (t.endsWith("...") || t.endsWith("…")) ar += "…";
        return ar;
    }

    /** ترجمة آليّة لنصّ فيه أرقام تُحفظ قالبًا إن بقيت الأرقام نفسها وبترتيبها؛ وإلّا null. */
    public static String template(String en, String ar) {
        Matcher a = NUM.matcher(en), b = NUM.matcher(ar);
        while (a.find()) if (!b.find() || !a.group().equals(b.group())) return null;
        if (b.find()) return null;
        return NUM.matcher(ar).replaceAll("#");
    }
    public static boolean hasNumber(String s) { return NUM.matcher(s).find(); }
}
