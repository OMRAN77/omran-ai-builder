package com.omran.screenar.core;

import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.function.Supplier;

/**
 * أندرويد يُضيع أحيانًا جواب سؤال عن نصّ على الشاشة، وينتظره خمس ثوانٍ لا يقطعها شيء: خمس ثوانٍ والصفحة إنجليزيّة.
 * العمل يجري على خيط جانبيّ وصاحبه ينتظره؛ إن طال سؤال واحد تُرك ذلك الخيط يكمل انتظاره وحده، ويُعاد العمل على خيط جديد.
 */
public final class Asker {
    /** طال الجواب: لم يكتمل العمل، ويُعاد. */
    public static final class Late extends RuntimeException { Late() { super("no answer", null, false, false); } }
    /** للخيط المتروك حين يستيقظ: Error لا تمسكه معالجات الأخطاء في الطريق، فلا يلمس شيئًا بعد تركه. */
    private static final class Left extends Error { Left() { super("left behind", null, false, false); } }

    /** جولة واحدة؛ asked: متى سُئل ما ننتظره الآن، أو صفر. */
    private static final class Turn { volatile boolean left; volatile long asked; }
    private static final ThreadLocal<Turn> MINE = new ThreadLocal<>();

    private final String name;
    private final int first, most;
    private int limit;
    private ExecutorService pool;
    public volatile int late;

    /** @param first مهلة السؤال. تتضاعف مع كلّ تركٍ متتالٍ حتّى most: تطبيق بطيء حقًّا يُجاب في النهاية. */
    public Asker(String name, int first, int most) { this.name = name; this.first = limit = first; this.most = most; }

    /** يُنادى من خيط واحد دائمًا، وهو واقف ما دام العمل يجري: لا يلمسان الحال معًا. */
    public <T> T run(Supplier<T> work) {
        if (pool == null) pool = Executors.newSingleThreadExecutor(r -> { Thread t = new Thread(r, name); t.setDaemon(true); return t; });
        Turn turn = new Turn();
        Future<T> f = pool.submit(() -> {
            MINE.set(turn);
            try { return work.get(); } finally { MINE.remove(); }
        });
        while (true) {
            try {
                T out = f.get(Math.max(20, limit / 8), TimeUnit.MILLISECONDS);
                limit = first;
                return out;
            } catch (TimeoutException e) {
                synchronized (turn) {   // وصل الجواب الآن أو تُرك: واحد منهما فقط
                    if (turn.asked == 0 || now() - turn.asked < limit) continue;
                    turn.left = true;
                }
                stop();
                late++;
                limit = Math.min(most, limit * 2);
                throw new Late();
            } catch (ExecutionException e) {
                limit = first;
                if (e.getCause() instanceof RuntimeException) throw (RuntimeException) e.getCause();
                throw new IllegalStateException(e.getCause());
            } catch (InterruptedException e) {
                turn.left = true;
                Thread.currentThread().interrupt();
                throw new Late();
            }
        }
    }

    /** كلّ سؤال ينتظر تطبيقًا آخر يمرّ من هنا. خارج run يُسأل مباشرة. */
    public static <T> T ask(Supplier<T> question) {
        Turn t = MINE.get();
        if (t == null) return question.get();
        t.asked = now();
        T out;
        try { out = question.get(); }
        finally { synchronized (t) { t.asked = 0; if (t.left) throw new Left(); } }
        return out;
    }

    public void stop() { if (pool != null) { pool.shutdown(); pool = null; } }

    private static long now() { return System.nanoTime() / 1_000_000; }
}
