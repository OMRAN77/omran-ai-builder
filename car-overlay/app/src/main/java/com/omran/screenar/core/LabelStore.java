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
    /** آخر سطر غاب ورجع، للتشخيص. */
    public String lastFlicker;
    /** سطر ممسوك ينتظر قراءة تؤكّد غيابه. */
    public boolean holding;

    public List<Label> shown() { return shown; }
    /** الأسطر نفسها في أماكنها الجديدة بعد حركة. */
    public void replace(List<Label> l) { shown = l; }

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
            Label best = null;
            for (Label o : old) {
                if (o.windowId != f.windowId || !o.original.equals(f.original)) continue;
                if (best == null || o.ink.distance(f.ink) < best.ink.distance(f.ink)) best = o;
            }
            if (best == null) { next.add(f); added.add(f); changed = true; continue; }
            old.remove(best);
            if (best.looksLike(f)) {
                best.missedAt = 0;
                best.style = f.style;   // الشكل نفسه والحالة تغيّرت (فُتح فوقه حوار): مراجعة اللون تتبع الحالة الجديدة
                best.node = f.node; best.spot = f.spot; best.flow = f.flow; best.baseX = f.baseX; best.baseY = f.baseY; best.spotX = f.spotX; best.spotY = f.spotY;
                next.add(best);
            }
            else { next.add(f); changed = true; }
        }

        int matched = fresh.size() - added.size();
        boolean samePage = matched > 0 && matched * 2 >= before;
        for (Iterator<Label> it = old.iterator(); it.hasNext();) {
            Label o = it.next();
            // من أوّل غياب لا من آخر ظهور: أثناء السحب تُقرأ القائمة وحدها فيقدم ظهور ما حولها وهو في مكانه.
            if (o.missedAt == 0) o.missedAt = Math.max(1, now);
            boolean keep = samePage && now - o.missedAt < GRACE_MS;
            for (int i = 0; keep && i < texts.size(); i++) if (texts.get(i).hits(o.ink)) keep = false;
            for (int i = 0; keep && i < added.size(); i++) if (added.get(i).ink.hits(o.ink)) keep = false;
            if (keep) { next.add(o); holding = true; continue; }
            changed = true;
            if (samePage) removed.put(spot(o), now);
        }
        if (!samePage && before > 0) removed.clear();
        for (Label a : added) {
            Long at = removed.remove(spot(a));
            if (at != null && now - at < FLICKER_MS) { flickers++; lastFlicker = spot(a) + " after " + (now - at); }
        }
        for (Iterator<Long> it = removed.values().iterator(); it.hasNext();) if (now - it.next() >= FLICKER_MS) it.remove();

        shown = next;
        if (changed) redraws++;
        return changed;
    }

    /**
     * قراءة لقائمة وهي تتحرّك: تضيف الصفوف الداخلة ولا تمسّ ما نعرف مكانه (قياسه وهو ساكن أدقّ)،
     * ولا تُزيل صفًّا إلّا إن حلّ غيره محلّه. التصحيح لقراءة السكون.
     */
    public boolean moving(List<Label> fresh, Flow list, long now) {
        scans++;
        lastGood = now;
        List<Label> next = new ArrayList<>(shown);
        boolean changed = false;
        for (Label f : fresh) {
            boolean known = false;
            // نصّ وحيد في القائمة هو نفسه ولو أخطأت قراءته المتحرّكة موضعه؛ المكرّر («تشغيل» في كلّ صفّ) بقربه فقط.
            int twins = 0;
            for (Label g : fresh) if (g.original.equals(f.original)) twins++;
            int near = twins == 1 && f.original.length() > 6 ? 250 : Math.max(50, f.ink.h() * 2);
            for (Label o : next) {
                if (o.flow == list && o.original.equals(f.original) && o.arabic.equals(f.arabic) && o.ink.distance(f.ink) < near) { known = true; o.missedAt = 0; break; }
            }
            if (known) continue;
            next.removeIf(o -> o.flow == list && o.ink.hits(f.ink));
            next.add(f);
            changed = true;
        }
        shown = next;
        if (changed) redraws++;
        return changed;
    }

    /**
     * القائمة وقفت وقُرئت وحدها: المقروء الآن هو الصحيح، فيحلّ محلّ كلّ ما عُرف مكانه وهي تتحرّك.
     * ما لم يُقرأ له شيء بعد (ينتظر قياسه) يبقى، إلّا إن وقع على نصّ آخر.
     */
    public boolean settle(List<Label> fresh, Flow list, List<Box> texts, long now) {
        scans++;
        lastGood = now;
        slip = 0;
        List<Label> old = new ArrayList<>(), next = new ArrayList<>();
        for (Label o : shown) if (o.flow == list) old.add(o); else next.add(o);
        boolean changed = false;
        for (Label f : fresh) {
            Label best = null;
            int twins = 0;
            for (Label g : fresh) if (g.original.equals(f.original)) twins++;
            for (Label o : shown) if (o.flow == list && o.original.equals(f.original)) twins++;
            for (Label o : old) if (o.original.equals(f.original) && (best == null || o.ink.distance(f.ink) < best.ink.distance(f.ink))) best = o;
            if (best != null) {
                old.remove(best);
                int far = best.ink.distance(f.ink);
                // «إيقاف» تحت كلّ صفّ: بُعد واحدة عن أختها ليس خطأ في المكان.
                if (far < 300 && twins == 2) slip = Math.max(slip, far);
                if (best.looksLike(f)) { next.add(best); continue; }
            }
            next.add(f);
            changed = true;
        }
        for (Label o : old) {
            boolean free = true;
            for (Box t : texts) free &= !t.hits(o.ink);
            for (Label f : fresh) free &= !f.ink.hits(o.ink);
            if (free) next.add(o); else changed = true;
        }
        shown = next;
        if (changed) redraws++;
        return changed;
    }

    /**
     * الراحة بين قراءتين على قدر كلفة السابقة، ولها سقف: القراءة الطويلة جدًّا انتظار لتطبيق مشغول لا عمل منّا، وثلاثة أضعافها
     * كانت تُعمينا عشر ثوانٍ بعد تعثّر واحد.
     */
    public static long gap(boolean moving, boolean waiting, long cost) {
        return moving ? Math.max(90, Math.min(cost, 400)) : Math.max(80, Math.min(waiting ? cost / 2 : cost * 3, 900));
    }

    private static final int SURE = 12;

    /** كم بكسلًا كانت أبعد ترجمة عن سطرها لحظة وقفت القائمة. */
    public int slip;

    /**
     * صفوف قُرئت والقائمة تجري: لحظة القراءة تُقدَّر تقديرًا، فيقع الصفّ الجديد فوق سطره أو تحته. الصفوف التي نعرف مكانها وقُرئت
     * معه تكشف الخطأ، فيُصحَّح به: القائمة جسم واحد.
     * @return أكيد؟ صفّان معروفان فأكثر، وكلّها وقعت في مكانها بعد التصحيح.
     */
    public static boolean steady(List<Label> fresh, List<Label> shown, Flow list) {
        int n = fresh.size();
        int[][] off = new int[n][];
        for (int i = 0; i < n; i++) {
            Label f = fresh.get(i), best = null;
            int twins = 0;
            for (Label g : fresh) if (g.original.equals(f.original)) twins++;
            if (twins > 1) continue;
            for (Label o : shown) {
                if (o.flow != list || !o.original.equals(f.original)) continue;
                Label then = o.now(new float[]{f.baseX, f.baseY});
                if (best == null || then.ink.distance(f.ink) < best.ink.distance(f.ink)) best = then;
            }
            if (best != null && best.ink.distance(f.ink) < 250) off[i] = new int[]{f.ink.l - best.ink.l, f.ink.t - best.ink.t};
        }
        int known = 0;
        boolean sure = true;
        for (int i = 0; i < n; i++) {
            List<Integer> x = new ArrayList<>(), y = new ArrayList<>();
            for (int d = 0; d < n && x.size() < 5; d++) for (int j : d == 0 ? new int[]{i} : new int[]{i - d, i + d}) {
                if (j >= 0 && j < n && off[j] != null) { x.add(off[j][0]); y.add(off[j][1]); }
            }
            if (x.isEmpty()) return false;
            java.util.Collections.sort(x);
            java.util.Collections.sort(y);
            Label f = fresh.get(i);
            f.baseX += x.get(x.size() / 2); f.spotX += x.get(x.size() / 2);
            f.baseY += y.get(y.size() / 2); f.spotY += y.get(y.size() / 2);
            if (off[i] == null) continue;
            known++;
            if (Math.abs(off[i][0] - x.get(x.size() / 2)) > SURE || Math.abs(off[i][1] - y.get(y.size() / 2)) > SURE) sure = false;
        }
        return sure && known > 1;
    }

    private static String spot(Label l) { return l.original + '@' + l.ink.l / 16 + ',' + l.ink.t / 16; }
}
