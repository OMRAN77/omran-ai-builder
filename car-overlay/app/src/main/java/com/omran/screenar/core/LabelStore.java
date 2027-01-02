package com.omran.screenar.core;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;

/**
 * مانع الوميض. الشاشة تُقرأ مرّات في الثانية، وكلّ قراءة قد تنقص سطرًا (قائمة تعيد بناء نفسها) أو تزيح بكسلًا.
 * هنا تُقارن القراءة بما هو معروض، فلا يتغيّر إلّا ما تغيّر فعلًا:
 *  - سطر باقٍ في مكانه لا يُعاد رسمه؛
 *  - سطر غاب قراءة واحدة والصفحة نفسها يبقى GRACE_MS، إلّا إن حلّ نصّ آخر محلّه؛
 *  - الصفحة تبدّلت: يزول القديم كلّه حالًا (لا ترجمة عالقة فوق كاميرا الرجوع مثلًا).
 */
public final class LabelStore {
    static final int JITTER = 2;
    public static final long GRACE_MS = 220;
    public static final long LOST_MS = 400;
    private static final long FLICKER_MS = 600;

    private List<Label> shown = new ArrayList<>();
    private long lastGood;
    private final Map<String, Long> removed = new HashMap<>();

    public int flickers, redraws, scans;
    /** سطر ممسوك ينتظر قراءة تؤكّد غيابه. */
    public boolean holding;

    public List<Label> shown() { return shown; }

    /** تعذّرت القراءة (النافذة تتبدّل): نمسك المعروض لحظة، ولا نتركه عالقًا. */
    public boolean unreadable(long now) {
        if (shown.isEmpty()) return false;
        holding = true;
        if (now - lastGood < LOST_MS) return false;
        return clear(now);
    }

    public boolean clear(long now) {
        holding = false;
        if (shown.isEmpty()) return false;
        // مسح كامل مقصود (صفحة أخرى أو إيقاف) لا يُحسب وميضًا.
        shown = new ArrayList<>();
        removed.clear();
        redraws++;
        return true;
    }

    /** @param texts أماكن كلّ النصوص المقروءة الآن بأيّ لغة. @return هل يلزم الرسم؟ */
    public boolean update(List<Label> fresh, List<Box> texts, long now) {
        scans++;
        lastGood = now;
        holding = false;
        List<Label> old = new ArrayList<>(shown), next = new ArrayList<>(), added = new ArrayList<>();
        int before = old.size();
        boolean changed = false;

        for (Label f : fresh) {
            f.lastSeen = now;
            Label best = null;
            for (Label o : old) {
                if (o.windowId != f.windowId || !o.original.equals(f.original)) continue;
                if (best == null || o.ink.distance(f.ink) < best.ink.distance(f.ink)) best = o;
            }
            if (best == null) { next.add(f); added.add(f); changed = true; continue; }
            old.remove(best);
            if (best.looksLike(f)) {
                best.lastSeen = now;
                best.style = f.style;   // الشكل نفسه والحالة تغيّرت (فُتح فوقه حوار): مراجعة اللون تتبع الحالة الجديدة
                best.node = f.node; best.spot = f.spot; best.area = f.area;
                next.add(best);
            }
            else { next.add(f); changed = true; }
        }

        int matched = fresh.size() - added.size();
        boolean samePage = matched > 0 && matched * 2 >= before;
        for (Iterator<Label> it = old.iterator(); it.hasNext();) {
            Label o = it.next();
            boolean keep = samePage && now - o.lastSeen < GRACE_MS;
            for (int i = 0; keep && i < texts.size(); i++) if (texts.get(i).hits(o.ink)) keep = false;
            for (int i = 0; keep && i < added.size(); i++) if (added.get(i).ink.hits(o.ink)) keep = false;
            if (keep) { next.add(o); holding = true; continue; }
            changed = true;
            if (samePage) removed.put(spot(o), now);
        }
        if (!samePage && before > 0) removed.clear();
        for (Label a : added) {
            Long at = removed.remove(spot(a));
            if (at != null && now - at < FLICKER_MS) flickers++;
        }
        for (Iterator<Long> it = removed.values().iterator(); it.hasNext();) if (now - it.next() >= FLICKER_MS) it.remove();

        shown = next;
        if (changed) redraws++;
        return changed;
    }

    private static String spot(Label l) { return l.original + '@' + l.ink.l / 16 + ',' + l.ink.t / 16; }
}
