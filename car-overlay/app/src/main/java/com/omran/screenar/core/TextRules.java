package com.omran.screenar.core;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/** أيّ نصّ على الشاشة يُترجم، وأيّه يُترك كما هو (عربيّ أصلًا، وحدة قياس، اختصار، رابط…). */
public final class TextRules {
    private TextRules() {}

    public static final int MAX_LENGTH = 600;

    private static final Pattern LINK = Pattern.compile("(?i)(https?://|www\\.)\\S+|\\S+@\\S+\\.\\S+");
    private static final Set<String> KEEP = new HashSet<>(Arrays.asList(
            "byd", "dilink", "android", "google", "youtube", "spotify", "carplay", "telegram", "whatsapp", "waze", "soundcloud", "netflix", "tiktok", "instagram", "snapchat", "facebook", "gboard",
            "carlife", "huawei", "anghami", "shahid", "apple", "wi-fi", "wifi", "usb", "gps",
            "km", "km/h", "kmh", "mph", "mi", "m", "cm", "mm", "ft", "kw", "kwh", "wh", "w", "v", "a", "ah", "hz", "khz", "mhz", "ghz",
            "psi", "bar", "kpa", "nm", "rpm", "l", "ml", "kg", "g", "gb", "mb", "kb", "tb", "gb/s", "mb/s", "kb/s", "°c", "°f", "c", "f",
            "hp", "gal", "gb", "us", "wep", "wpa", "wpa2", "wpa3", "psk", "eap", "ssid", "s", "sec", "min", "h", "hr", "am", "pm", "kwh/100km", "l/100km", "kwh/100", "x", "db"));

    /** قائمة اللغات: كلّ لغة باسمها عند أهلها، فمن يبحث عن لغته يجدها. */
    private static final Set<String> LANGUAGES = new HashSet<>(Arrays.asList("English", "English (Australia)", "Bosanski (latinica)",
            "Català", "Hrvatski", "Česky", "Čeština", "Dansk", "Deutsch", "Lietuvių", "Suomi", "Français", "Français (Canada)", "Magyar",
            "Bahasa Indonesia", "Indonesia", "Italiano", "Latviešu", "Lietuviešu", "Eesti", "Bahasa Melayu", "Melayu", "Nederlands", "Norsk",
            "Polski", "Português", "Português (Brasil)", "Português (Portugal)", "Română", "Srpski (latinica)", "Slovenské", "Slovenčina",
            "Slovenščina", "Español", "Español (América)", "Svenska", "Türkçe", "O'zbek", "Tiếng Việt", "Android Auto", "Apple CarPlay",
            "Dynaudio Stellar", "DiSound Cubix", "中文", "简体中文", "繁體中文", "繁体中文", "日本語", "简体", "繁體"));

    /** لوحة سيّارة صينيّة: «粤B·12345». */
    private static final Pattern PLATE = Pattern.compile("[\\u4E00-\\u9FFF][A-Z][·• ]?[A-Z0-9]{5,6}");

    /** نصّ يُترجم: إنجليزيّ أو صينيّ. */
    public static boolean isForeign(String s) { return isEnglish(s) || isChinese(s); }

    /** فيه حرف صينيّ ولو واحدًا («家»)، بلا عربيّ ولا حروف يابانيّة أو كوريّة. */
    public static boolean isChinese(String s) {
        if (s == null || s.length() > MAX_LENGTH) return false;
        boolean han = false;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if ((c >= 0x0600 && c <= 0x06FF) || (c >= 0x3041 && c <= 0x30FA) || (c >= 0xAC00 && c <= 0xD7A3)) return false;
            if (isHan(c)) han = true;
        }
        return han;
    }

    static boolean isHan(char c) { return c >= 0x3400 && c <= 0x9FFF; }

    /** فيه إنجليزيّ يستحقّ البحث؟ السطر الذي فيه حرف عربيّ مترجم أصلًا (ولو بقي فيه اسم علم). */
    public static boolean isEnglish(String s) {
        if (s == null || s.length() > MAX_LENGTH) return false;
        int latin = 0;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c >= 0x0600 && c <= 0x06FF) return false;
            if (isLatin(c)) latin++;
        }
        return latin >= 2;
    }

    /** بعد أن لا يجده القاموس: هل يُترك كما هو بدل أن تُفسده الترجمة الآليّة؟ */
    public static boolean keepAsIs(String s) {
        if (LINK.matcher(s).find() || LANGUAGES.contains(s.trim())) return true;
        if (isChinese(s)) return PLATE.matcher(s.trim()).matches();
        String[] tokens = s.trim().split("[\\s,;:()\\[\\]|·•]+");
        int words = 0;
        for (String raw : tokens) {
            String k = raw.replaceAll("^[+\\-~<>≈.]+|[.%]+$", "");
            // 45km/h و230V: الرقم ملتصق بالوحدة
            String unit = k.replaceAll("^[0-9]+([.,:/][0-9]+)*", "").toLowerCase(Locale.ROOT);
            if (unit.isEmpty() || KEEP.contains(unit) || KEEP.contains(k.toLowerCase(Locale.ROOT))) continue;
            if (isCode(k)) continue;
            words++;
        }
        return words == 0;
    }

    /** ESP وV2L و5G وiPhone وLFA3B2C: أسماء ورموز لا كلمات. */
    private static boolean isCode(String k) {
        boolean digit = false, lower = false, innerUpper = false;
        int letters = 0;
        for (int i = 0; i < k.length(); i++) {
            char c = k.charAt(i);
            if (Character.isDigit(c)) digit = true;
            if (isLatin(c)) letters++;
            if (Character.isLowerCase(c)) lower = true;
            if (i > 0 && Character.isUpperCase(c) && Character.isLowerCase(k.charAt(i - 1))) innerUpper = true;
        }
        if (letters == 0) return true;
        if (digit) return true;
        if (k.indexOf('-') > 0 || k.indexOf('/') > 0) return false;
        return innerUpper || (!lower && letters <= 4);
    }

    /** الصياح يربك الترجمة الآليّة: «DRIVING ASSISTANCE» ← «Driving assistance». */
    public static String forMachine(String s) {
        if (isChinese(s)) return s.trim().replaceAll("\\s+", " ");
        String t = s.trim().replaceAll("[ \\t\\u00A0]+", " ");
        boolean lower = false;
        for (int i = 0; i < t.length(); i++) if (Character.isLowerCase(t.charAt(i))) lower = true;
        if (lower || t.length() < 2) return t;
        return t.charAt(0) + t.substring(1).toLowerCase(Locale.ROOT);
    }

    private static final Pattern ADS = Pattern.compile("(?i)\\bADS\\b"), GLUED = Pattern.compile("(?i)\\bADS(?:service|package|feature|subscription)s?\\b"), ADVERT = Pattern.compile("(?:ال)?إعلان(?:ات|يّة|ية|ي)?|(?:ال)?اعلان(?:ات|ية|ي)?");

    /** ADS في هذه السيارة اسم نظام القيادة، والمترجم الآليّ يظنّه «إعلانات». @return null إن ضاع الاسم. */
    public static String keepNames(String en, String ar) {
        // «ADS Service» رجعت «ADSSERVICE»: كلمتان ألصقهما المترجم، يبقى الاسم وحده.
        if (ADS.matcher(en).find()) ar = GLUED.matcher(ar).replaceAll("ADS");
        if (!ADS.matcher(en).find() || ADS.matcher(ar).find()) return ar;
        String fixed = ADVERT.matcher(ar).replaceFirst("ADS");
        return ADS.matcher(fixed).find() ? fixed : null;
    }

    public static boolean hasArabic(String s) {
        for (int i = 0; s != null && i < s.length(); i++) if (s.charAt(i) >= 0x0600 && s.charAt(i) <= 0x06FF) return true;
        return false;
    }

    private static boolean isLatin(char c) {
        return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= 0xC0 && c <= 0x24F);
    }
}
