package com.omran.carpull.core;

import java.io.File;
import java.nio.file.Files;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/** يجمع قائمة الملفّات. قراءة فقط. */
public final class Scan {
    public final List<Item> items = new ArrayList<>();
    /** مسارات أقفلها النظام: تُكتب للمالك ولا تُخفى. */
    public final List<String> locked = new ArrayList<>();

    public Scan walk(File root, Set<String> skip) {
        ArrayDeque<File> todo = new ArrayDeque<>();
        todo.add(root);
        while (!todo.isEmpty()) {
            File dir = todo.poll();
            File[] kids = dir.listFiles();
            if (kids == null) { locked.add(dir.getPath() + "/"); continue; }
            for (File f : kids) {
                if (skip.contains(f.getPath()) || Files.isSymbolicLink(f.toPath())) continue;
                if (f.isDirectory()) todo.add(f);
                else if (f.isFile()) items.add(new Item(f, f.getPath().substring(1)));
                else if (!f.exists()) locked.add(f.getPath());
            }
        }
        return sort();
    }

    public Scan sort() {
        items.sort((a, b) -> a.name.compareToIgnoreCase(b.name));
        return this;
    }

    public long bytes() {
        long n = 0;
        for (Item i : items) n += i.size;
        return n;
    }
}
