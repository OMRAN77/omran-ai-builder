package com.omran.screenar.core;

/** ترجمة واحدة في مكانها، جاهزة للرسم. */
public final class Label {
    public static final int LEFT = 0, CENTER = 1, RIGHT = 2;

    public final int windowId;
    public final String original, arabic;
    /** مكان الحروف الإنجليزيّة التي تُغطّى، وأقصى ما تمتدّ إليه العربيّة. */
    public final Box ink;
    /** يضيق حين يزاحمه جاره، ولا يتّسع. */
    public Box room;
    public final int anchor, lines, background, color;
    /** ما وراءه كما قيس حوله؛ null: لم يُقس بعد فيُرسم بلونه. */
    public volatile Ground ground;
    /** نصّ رأيناه ولم يقله أندرويد: خلفيّته شفّافة بقدر لا تراه العين، ومنه نعرف أنّ ما تحته تغيّر. */
    public int alpha = 255;
    public final float textSize;
    /** الجزء الظاهر حين يقصّ طرف القائمة السطر، وإلّا null. */
    public Box clip;
    /** مفتاح لونه، والمستطيل المرسوم فعلًا — لمراجعة اللون بعد الرسم. */
    public String style;
    public Box painted;
    /** تخطيط النصّ الجاهز (StaticLayout) — يُبنى مرّة ولا يدخل في المقارنة. */
    public Object drawn;
    /** ما حوله في آخر لقطة راجعته: بها يُعرف أنّ شيئًا غطّاه. null: لم تره لقطة بعد. */
    public volatile int[] around;
    /** العنصر الأصليّ وحدوده حين قُرئ — ليُسأل عن مكانه. */
    public Object node;
    public Box spot;
    /** القائمة التي يتحرّك معها (null: لا نعرفها)، ومقدار حركتها حين كان في ink. */
    public volatile Flow flow;
    public volatile float baseX, baseY;
    /** مقدار حركتها حين قُرئ spot؛ لا يتغيّر مع النقل. */
    public float spotX, spotY;
    /** أوّل قراءة غاب عنها، أو صفر. */
    long missedAt;

    public Label(int windowId, String original, String arabic, Box ink, Box room, int anchor, int lines,
                 float textSize, int background, int color) {
        this.windowId = windowId; this.original = original; this.arabic = arabic; this.ink = ink; this.room = room;
        this.anchor = anchor; this.lines = lines; this.textSize = textSize; this.background = background; this.color = color;
    }

    /** نفسه في المكان الذي وصلت إليه قائمته. */
    public Label now(float[] off) {
        int x = Math.round(off[0] - baseX), y = Math.round(off[1] - baseY);
        if (flow == null || (x == 0 && y == 0)) return this;
        Label l = new Label(windowId, original, arabic, ink.move(x, y), room.move(x, y), anchor, lines, textSize, background, color);
        l.ground = ground; l.alpha = alpha; l.around = around;
        l.style = style; l.drawn = drawn; l.node = node; l.flow = flow; l.missedAt = missedAt;
        if (painted != null) l.painted = painted.move(x, y);
        l.spot = spot; l.spotX = spotX; l.spotY = spotY;
        l.baseX = baseX + x; l.baseY = baseY + y;
        return l;
    }

    /** @param o المقروء الآن. ما لم تُقس خلفيّته هناك يبقى على خلفيّته هنا. */
    boolean looksLike(Label o) {
        return arabic.equals(o.arabic) && color == o.color && (o.ground != null ? o.ground == ground : (ground != null && java.util.Objects.equals(style, o.style)) || background == o.background)
                && java.util.Objects.equals(clip, o.clip) && Math.abs(textSize - o.textSize) < 1f && ink.near(o.ink, LabelStore.JITTER);
    }
}
