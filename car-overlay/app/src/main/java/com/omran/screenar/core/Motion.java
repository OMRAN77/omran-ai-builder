package com.omran.screenar.core;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

/**
 * ما يتحرّك لا تُرسم فوقه ترجمة. أندرويد يُبلّغ عن التمرير كلّ 100 م.ث، فالترجمة تصل دائمًا بعد السطر وتقع فوق غيره
 * (رآه المالك في سيارته). تختفي ترجمة المساحة المتحرّكة وحدها، وترجع كلّها معًا بعد أن تقف.
 * يُستدعى من خيطين: خبر التمرير من خيط الواجهة، والقراءة من خيطها.
 */
public final class Motion {
    public static final long SETTLE_MS = 180;
    /** تبقى بعد انتهائها: قراءة طويلة بدأت أثناء الحركة تُقاس ببدايتها. */
    private static final long KEEP_MS = 8000;
    private static final int STEP = 3, FAR = 700;

    private static final class Area { int window; Box box; long until; }
    private final List<Area> areas = new ArrayList<>();

    /** box = null: النافذة كلّها. */
    public synchronized void moved(int window, Box box, long now) {
        for (Area a : areas) {
            if (a.window != window || !java.util.Objects.equals(a.box, box)) continue;
            a.until = Math.max(a.until, now + SETTLE_MS);
            return;
        }
        Area a = new Area();
        a.window = window; a.box = box; a.until = now + SETTLE_MS;
        areas.add(a);
    }

    /** انتقل كلّه؟ طرف واحد تغيّر = النصّ طال أو قصّته الحافّة، لا حركة. */
    public static boolean shifted(Box a, Box b) { return both(b.l - a.l, b.r - a.r) || both(b.t - a.t, b.b - a.b); }

    private static boolean both(int x, int y) { return Math.abs(x) > STEP && Math.abs(y) > STEP && (x > 0) == (y > 0); }

    /** حركة لم يُبلَّغ عنها بعد: النصّ نفسه في مكان آخر. سطر مكرّر («تشغيل» في كلّ صفّ) بقي واحد منه مكانه لا يُعدّ حركة. */
    public synchronized boolean observe(List<Label> before, List<Label> fresh, long now) {
        boolean any = false;
        for (Label f : fresh) {
            Label near = null;
            for (Label o : before) {
                if (o.windowId != f.windowId || !o.original.equals(f.original)) continue;
                if (near == null || o.ink.distance(f.ink) < near.ink.distance(f.ink)) near = o;
            }
            if (near == null || near.ink.near(f.ink, STEP) || near.ink.distance(f.ink) > FAR) continue;
            if (near.ink.w() != f.ink.w()) continue;   // تغيّر محتواه أو حجمه، لا موضعه
            boolean stayed = false;
            for (Label g : fresh) if (g.windowId == near.windowId && g.original.equals(near.original) && g.ink.near(near.ink, STEP)) stayed = true;
            if (stayed) continue;
            any = true;
            // الجار الذي دخل الشاشة الآن لا سابق له: المساحة أعرض من السطر نفسه.
            Box a = near.ink, b = f.ink;
            moved(f.windowId, new Box(Math.min(a.l, b.l), Math.min(a.t, b.t), Math.max(a.r, b.r), Math.max(a.b, b.b)), now);
        }
        return any;
    }

    public synchronized boolean covers(Label l, long now) {
        for (Area a : areas) if (a.window == l.windowId && now < a.until && (a.box == null || a.box.hits(l.ink))) return true;
        return false;
    }

    /** متى تقف آخر مساحة؟ 0 إن كان كلّ شيء ساكنًا. */
    public synchronized long until(long now) {
        long end = 0;
        for (Iterator<Area> it = areas.iterator(); it.hasNext();) {
            Area a = it.next();
            if (now >= a.until + KEEP_MS) it.remove(); else if (now < a.until) end = Math.max(end, a.until);
        }
        return end;
    }
}
