package com.omran.screenar.core;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * صفحة تنفتح وهي تنزلق إلى مكانها: لا يُرسم سطر منها حتّى يُرى في مكانه نفسه مرّتين، وإلّا ظهرت العربيّة بجانب سطرها
 * أو فوق أيقونة غيره ثلث ثانية. سطر جديد في صفحة معروضة لا ينتظر.
 */
public final class Opening {
    public static final int STILL_MS = 90, OPEN_MS = 700;

    private static final class Spot { Box at; long since; }

    private Map<String, Spot> spots = new HashMap<>();
    private long openedAt = -1;
    /** كم سطرًا ينتظر وقوفه: القراءة التالية قريبة ومن المصدر. */
    public int held;

    /** @param page وصل خبر صفحة جديدة. @return ما يجوز رسمه الآن. */
    public List<Label> ready(List<Label> fresh, List<Label> shown, boolean page, long now) {
        Map<String, Spot> next = new HashMap<>();
        Set<String> here = new HashSet<>();
        for (Label l : shown) here.add(l.windowId + "|" + l.original);
        List<Label> ready = new ArrayList<>();
        int known = 0;
        for (Label l : fresh) {
            String text = l.windowId + "|" + l.original, key = text;
            for (int i = 1; next.containsKey(key); i++) key = text + "|" + i;
            Spot s = spots.get(key);
            if (s == null || !s.at.near(l.ink, LabelStore.JITTER)) { s = new Spot(); s.since = now; s.at = l.ink; }
            next.put(key, s);
            boolean old = here.contains(text);
            if (old) known++;
            if (old || now - s.since >= STILL_MS) ready.add(l);
        }
        spots = next;
        held = 0;
        if (ready.size() == fresh.size() || known * 2 >= fresh.size()) { openedAt = -1; return fresh; }
        if (openedAt < 0 || page) openedAt = now;
        if (now - openedAt > OPEN_MS) return fresh;   // لا تقف أبدًا: خير من أن تبقى أجنبيّة
        held = fresh.size() - ready.size();
        return ready;
    }
}
