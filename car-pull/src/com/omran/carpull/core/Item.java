package com.omran.carpull.core;

import java.io.File;

/** ملفّ واحد في السيارة واسمه داخل الحزمة. */
public final class Item {
    public final File file;
    public final String name;
    public final long size;

    public Item(File file, String name) {
        this.file = file;
        this.name = name;
        this.size = file.length();
    }
}
