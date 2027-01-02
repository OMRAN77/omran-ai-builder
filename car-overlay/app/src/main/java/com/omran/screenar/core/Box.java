package com.omran.screenar.core;

/** مستطيل بإحداثيّات الشاشة — بديل android.graphics.Rect كي يُختبر المنطق على أيّ جهاز. */
public final class Box {
    public final int l, t, r, b;

    public Box(int l, int t, int r, int b) { this.l = l; this.t = t; this.r = r; this.b = b; }

    public int w() { return r - l; }
    public int h() { return b - t; }
    public boolean empty() { return r <= l || b <= t; }
    public boolean hits(Box o) { return l < o.r && o.l < r && t < o.b && o.t < b; }
    public boolean sameRow(Box o) { return t < o.b && o.t < b; }

    public boolean near(Box o, int px) {
        return Math.abs(l - o.l) <= px && Math.abs(t - o.t) <= px && Math.abs(r - o.r) <= px && Math.abs(b - o.b) <= px;
    }

    public Box move(int x, int y) { return new Box(l + x, t + y, r + x, b + y); }

    public Box clip(Box o) {
        return new Box(Math.max(l, o.l), Math.max(t, o.t), Math.min(r, o.r), Math.min(b, o.b));
    }

    public int distance(Box o) {
        return Math.abs((l + r) - (o.l + o.r)) / 2 + Math.abs((t + b) - (o.t + o.b)) / 2;
    }

    @Override public boolean equals(Object x) {
        return x instanceof Box && l == ((Box) x).l && t == ((Box) x).t && r == ((Box) x).r && b == ((Box) x).b;
    }
    @Override public int hashCode() { return ((l * 31 + t) * 31 + r) * 31 + b; }
    @Override public String toString() { return "[" + l + "," + t + " " + r + "," + b + "]"; }
}
