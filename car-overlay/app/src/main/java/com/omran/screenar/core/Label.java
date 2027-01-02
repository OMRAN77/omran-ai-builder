package com.omran.screenar.core;

/** ترجمة واحدة في مكانها، جاهزة للرسم. */
public final class Label {
    public static final int LEFT = 0, CENTER = 1, RIGHT = 2;

    public final int windowId;
    public final String original, arabic;
    /** مكان الحروف الإنجليزيّة التي تُغطّى، وأقصى ما تمتدّ إليه العربيّة. */
    public final Box ink, room;
    public final int anchor, lines, background, color;
    public final float textSize;
    /** الجزء الظاهر حين يقصّ طرف القائمة السطر، وإلّا null. */
    public Box clip;
    /** مفتاح لونه، والمستطيل المرسوم فعلًا — لمراجعة اللون بعد الرسم. */
    public String style;
    public Box painted;
    /** تخطيط النصّ الجاهز (StaticLayout) — يُبنى مرّة ولا يدخل في المقارنة. */
    public Object drawn;
    /** العنصر الأصليّ وحدوده حين قُرئ، والقائمة التي يتحرّك داخلها (null: لا نعرفها) — ليُسأل عن مكانه. */
    public Object node;
    public Box spot, area;
    long lastSeen;

    public Label(int windowId, String original, String arabic, Box ink, Box room, int anchor, int lines,
                 float textSize, int background, int color) {
        this.windowId = windowId; this.original = original; this.arabic = arabic; this.ink = ink; this.room = room;
        this.anchor = anchor; this.lines = lines; this.textSize = textSize; this.background = background; this.color = color;
    }

    boolean looksLike(Label o) {
        return arabic.equals(o.arabic) && background == o.background && color == o.color
                && java.util.Objects.equals(clip, o.clip) && Math.abs(textSize - o.textSize) < 1f && ink.near(o.ink, LabelStore.JITTER);
    }
}
