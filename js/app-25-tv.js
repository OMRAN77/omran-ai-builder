// 📺 تلفزيون عمران — دليل قنوات عالمي بمصادر بث مباشر رسمية فقط (HLS/DASH).
// المبدأ الثابت: لا روابط m3u8 مسرّبة ولا إعادة بث — أي بلاغ حقوق يقتل
// التطبيق من المتاجر. تضمين live_stream يشير دائمًا لبث القناة الجاري،
// فلا روابط تموت ولا صيانة يدوية.
(function(){
  'use strict';

  /* البلدان — الكود ← الاسم والعلم */
  var TV_COUNTRIES = {
    ae: ['الإمارات', 'UAE', '🇦🇪'],
    sa: ['السعودية', 'Saudi Arabia', '🇸🇦'],
    qa: ['قطر', 'Qatar', '🇶🇦'],
    kw: ['الكويت', 'Kuwait', '🇰🇼'],
    bh: ['البحرين', 'Bahrain', '🇧🇭'],
    om: ['عُمان', 'Oman', '🇴🇲'],
    eg: ['مصر', 'Egypt', '🇪🇬'],
    jo: ['الأردن', 'Jordan', '🇯🇴'],
    lb: ['لبنان', 'Lebanon', '🇱🇧'],
    iq: ['العراق', 'Iraq', '🇮🇶'],
    ps: ['فلسطين', 'Palestine', '🇵🇸'],
    ye: ['اليمن', 'Yemen', '🇾🇪'],
    sd: ['السودان', 'Sudan', '🇸🇩'],
    ma: ['المغرب', 'Morocco', '🇲🇦'],
    dz: ['الجزائر', 'Algeria', '🇩🇿'],
    tn: ['تونس', 'Tunisia', '🇹🇳'],
    ly: ['ليبيا', 'Libya', '🇱🇾'],
    tr: ['تركيا', 'Turkey', '🇹🇷'],
    in_: ['الهند', 'India', '🇮🇳'],
    pk: ['باكستان', 'Pakistan', '🇵🇰'],
    bd: ['بنغلاديش', 'Bangladesh', '🇧🇩'],
    ph: ['الفلبين', 'Philippines', '🇵🇭'],
    id_: ['إندونيسيا', 'Indonesia', '🇮🇩'],
    lk: ['سريلانكا', 'Sri Lanka', '🇱🇰'],
    np: ['نيبال', 'Nepal', '🇳🇵'],
    uk: ['بريطانيا', 'UK', '🇬🇧'],
    us: ['أمريكا', 'USA', '🇺🇸'],
    fr: ['فرنسا', 'France', '🇫🇷'],
    de: ['ألمانيا', 'Germany', '🇩🇪'],
    ru: ['روسيا', 'Russia', '🇷🇺'],
    af: ['أفغانستان', 'Afghanistan', '🇦🇫'],
    am: ['أرمينيا', 'Armenia', '🇦🇲'],
    ar_: ['الأرجنتين', 'Argentina', '🇦🇷'],
    at: ['النمسا', 'Austria', '🇦🇹'],
    au: ['أستراليا', 'Australia', '🇦🇺'],
    az: ['أذربيجان', 'Azerbaijan', '🇦🇿'],
    be: ['بلجيكا', 'Belgium', '🇧🇪'],
    bg: ['بلغاريا', 'Bulgaria', '🇧🇬'],
    bo: ['بوليفيا', 'Bolivia', '🇧🇴'],
    br: ['البرازيل', 'Brazil', '🇧🇷'],
    ca: ['كندا', 'Canada', '🇨🇦'],
    ch: ['سويسرا', 'Switzerland', '🇨🇭'],
    cl: ['تشيلي', 'Chile', '🇨🇱'],
    cm: ['الكاميرون', 'Cameroon', '🇨🇲'],
    cn: ['الصين', 'China', '🇨🇳'],
    co: ['كولومبيا', 'Colombia', '🇨🇴'],
    cz: ['التشيك', 'Czechia', '🇨🇿'],
    dk: ['الدنمارك', 'Denmark', '🇩🇰'],
    do: ['الدومينيكان', 'Dominican Rep.', '🇩🇴'],
    ec: ['الإكوادور', 'Ecuador', '🇪🇨'],
    es: ['إسبانيا', 'Spain', '🇪🇸'],
    et: ['إثيوبيا', 'Ethiopia', '🇪🇹'],
    fi: ['فنلندا', 'Finland', '🇫🇮'],
    ge: ['جورجيا', 'Georgia', '🇬🇪'],
    gh: ['غانا', 'Ghana', '🇬🇭'],
    gr: ['اليونان', 'Greece', '🇬🇷'],
    hk: ['هونغ كونغ', 'Hong Kong', '🇭🇰'],
    hr: ['كرواتيا', 'Croatia', '🇭🇷'],
    hu: ['المجر', 'Hungary', '🇭🇺'],
    ie: ['أيرلندا', 'Ireland', '🇮🇪'],
    il: ['إسرائيل', 'Israel', '🇮🇱'],
    it: ['إيطاليا', 'Italy', '🇮🇹'],
    jp: ['اليابان', 'Japan', '🇯🇵'],
    ke: ['كينيا', 'Kenya', '🇰🇪'],
    kr: ['كوريا الجنوبية', 'South Korea', '🇰🇷'],
    kz: ['كازاخستان', 'Kazakhstan', '🇰🇿'],
    mx: ['المكسيك', 'Mexico', '🇲🇽'],
    my: ['ماليزيا', 'Malaysia', '🇲🇾'],
    ng: ['نيجيريا', 'Nigeria', '🇳🇬'],
    nl: ['هولندا', 'Netherlands', '🇳🇱'],
    no: ['النرويج', 'Norway', '🇳🇴'],
    nz: ['نيوزيلندا', 'New Zealand', '🇳🇿'],
    pl: ['بولندا', 'Poland', '🇵🇱'],
    pt: ['البرتغال', 'Portugal', '🇵🇹'],
    py: ['باراغواي', 'Paraguay', '🇵🇾'],
    ro: ['رومانيا', 'Romania', '🇷🇴'],
    rs: ['صربيا', 'Serbia', '🇷🇸'],
    se: ['السويد', 'Sweden', '🇸🇪'],
    sg: ['سنغافورة', 'Singapore', '🇸🇬'],
    sn: ['السنغال', 'Senegal', '🇸🇳'],
    th: ['تايلاند', 'Thailand', '🇹🇭'],
    tw: ['تايوان', 'Taiwan', '🇹🇼'],
    tz: ['تنزانيا', 'Tanzania', '🇹🇿'],
    ua: ['أوكرانيا', 'Ukraine', '🇺🇦'],
    ug: ['أوغندا', 'Uganda', '🇺🇬'],
    uz: ['أوزبكستان', 'Uzbekistan', '🇺🇿'],
    ve: ['فنزويلا', 'Venezuela', '🇻🇪'],
    vn: ['فيتنام', 'Vietnam', '🇻🇳'],
    za: ['جنوب أفريقيا', 'South Africa', '🇿🇦'],
    intl: ['عالمية', 'International', '🌍'],
  };

  var TV_CATS = {
    news: ['أخبار', 'News', '📰'],
    sports: ['رياضة', 'Sports', '⚽'],
    general: ['عامة', 'General', '📺'],
    drama: ['دراما', 'Drama', '🎭'],
    movies: ['أفلام', 'Movies', '🎬'],
    music: ['طرب', 'Music', '🎵'],
    religion: ['دينية', 'Religion', '🕌'],
    kids: ['أطفال', 'Kids', '🧸'],
    biz: ['اقتصاد', 'Business', '📊'],
  };

  /* الدليل: n الاسم · h معرّف مرجعي · c البلد · g القسم.
   * h لا يُستعمل للتشغيل؛ مصدر التشغيل المباشر هو m أو tv-streams.json فقط. */
  var TV_CH = [
    // ——— الإمارات
    { n: 'سكاي نيوز عربية', h: 'skynewsarabia', c: 'ae', g: 'news' },
    { n: 'العربية', h: 'AlArabiya', c: 'ae', g: 'news' },
    { n: 'الحدث', h: 'AlHadath', c: 'ae', g: 'news' },
    { n: 'تلفزيون دبي', h: 'dubai_tv', c: 'ae', g: 'general', f: 'https://www.dubaiplus.net/web/epg?channel=702096936061' },
    { n: 'قناة الشارقة', h: 'sharjahtv', c: 'ae', g: 'general' },
    { n: 'أبوظبي الرياضية', h: 'ADSportsTV', c: 'ae', g: 'sports' },
    { n: 'دبي الرياضية', h: 'DubaiSportsTV', c: 'ae', g: 'sports', f: 'https://www.dubaiplus.net/web/epg?channel=702096936067' },
    { n: 'دبي الرياضية 2', c: 'ae', g: 'sports', f: 'https://www.dubaiplus.net/web/epg?channel=702096936079' }, /* v-tv-dubaiplus-frame */
    { n: 'الشارقة الرياضية', c: 'ae', g: 'sports', h: 'sharjahSports' },
    { n: 'CNBC عربية', h: 'cnbcarabia', c: 'ae', g: 'biz' },
    { n: 'الشرق للأخبار', h: 'asharqnews', c: 'ae', g: 'news' },
    { n: 'الشرق بلومبرغ', h: 'AsharqBusiness', c: 'ae', g: 'biz' },
    // ——— السعودية
    { n: 'الإخبارية', h: 'alekhbariyatv', c: 'sa', g: 'news' },
    { n: 'قناة SSC الرياضية', h: 'ssc_sports', c: 'sa', g: 'sports' },
    { n: 'قناة القرآن الكريم — مكة', h: 'quraantv', c: 'sa', g: 'religion' },
    { n: 'قناة السنة النبوية — المدينة', h: 'sunnahtv', c: 'sa', g: 'religion' },
    { n: 'روتانا خليجية', h: 'RotanaKhalijia', c: 'sa', g: 'general' },
    // ——— دراما ومنوّعات وأفلام (بثّ حرّ FTA — يُفحَص CORS/الحياة يوميًّا فيُخفى ما لا يعمل على أندرويد)
    { n: 'MBC 1', c: 'sa', g: 'general', h: 'mbc1' },
    { n: 'MBC 4', c: 'sa', g: 'general', h: 'mbc4' },
    { n: 'MBC 5', c: 'sa', g: 'general', h: 'mbc5' }, /* v-tv-fta */
    { n: 'MBC دراما', c: 'sa', g: 'drama', h: 'mbcDrama' },
    { n: 'MBC+ دراما', c: 'sa', g: 'drama', h: 'mbcPlusDrama' },
    { n: 'MBC بوليوود', c: 'sa', g: 'movies', h: 'mbcBollywood' },
    { n: 'MBC مود', c: 'sa', g: 'music', h: 'mbcMood' },
    { n: 'روتانا دراما', c: 'sa', g: 'drama', h: 'rotanaDrama' },
    { n: 'روتانا سينما', c: 'sa', g: 'movies', h: 'rotanaCinema' },
    { n: 'روتانا كلاسيك', c: 'sa', g: 'movies', h: 'rotanaClassic' },
    { n: 'روتانا كوميدي', c: 'sa', g: 'drama', h: 'rotanaComedy' },
    { n: 'روتانا موسيقى', c: 'sa', g: 'music', h: 'rotanaMusic' },
    { n: 'روتانا كليب', c: 'sa', g: 'music', h: 'rotanaClip' },
    { n: 'أفلام', c: 'sa', g: 'movies', h: 'aflam' },
    { n: 'Movies Action', c: 'sa', g: 'movies', h: 'moviesAction' },
    { n: 'Movies Thriller', c: 'sa', g: 'movies', h: 'moviesThriller' },
    { n: 'LBC', c: 'sa', g: 'general', h: 'lbcSat' },
    { n: 'MBC مصر', c: 'eg', g: 'general', h: 'mbcMasr' },
    { n: 'MBC مصر 2', c: 'eg', g: 'general', h: 'mbcMasr2' },
    { n: 'MBC مصر دراما', c: 'eg', g: 'drama', h: 'mbcMasrDrama' },
    { n: 'CBC دراما', c: 'eg', g: 'drama', h: 'cbcDrama' },
    { n: 'روتانا سينما مصر', c: 'eg', g: 'movies', h: 'rotanaCinemaMasr' },
    { n: 'عجمان', c: 'ae', g: 'general', h: 'ajmanTV' },
    { n: 'الشارقة 2', c: 'ae', g: 'general', h: 'sharjah2' },
    { n: 'الفجيرة', c: 'ae', g: 'general', h: 'fujairahTV' },
    /* v-tv-uae (المالك: «قنوات الإمارات الرياضية والعادية رتبها»): قنوات رسميّة لها رابط عامّ في الفهرس —
       الوسطى والشرقية من كلباء (مؤسّسة الشارقة للإعلام) وبرامج العربية (دبي). */
    { n: 'الوسطى', c: 'ae', g: 'general', h: 'alWoustaTV' },
    { n: 'الشرقية من كلباء', c: 'ae', g: 'general', h: 'kalbaTV' },
    { n: 'برامج العربية', c: 'ae', g: 'general', h: 'alArabiyaPrograms' },
    { n: 'سبيستون', c: 'ae', g: 'kids', h: 'spacetoon' },
    // ——— قطر
    { n: 'الجزيرة', h: 'aljazeera', c: 'qa', g: 'news' },
    { n: 'الجزيرة مباشر', h: 'aljazeeramubasher', c: 'qa', g: 'news' },
    { n: 'الجزيرة الإنجليزية', h: 'AlJazeeraEnglish', c: 'qa', g: 'news' },
    { n: 'قطر التلفزيون', h: 'QatarTelevision', c: 'qa', g: 'general' },
    { n: 'الكأس الرياضية', h: 'AlkassTVSports', c: 'qa', g: 'sports' },
    // ——— الكويت / البحرين / عُمان
    { n: 'تلفزيون الكويت', h: 'KWTTV1', c: 'kw', g: 'general' },
    { n: 'تلفزيون البحرين', h: 'BahrainTV', c: 'bh', g: 'general' },
    { n: 'عُمان التلفزيون', h: 'OmanTVGeneral', c: 'om', g: 'general' },
    // ——— مصر
    { n: 'القاهرة الإخبارية', h: 'AlQaheraNews', c: 'eg', g: 'news' },
    { n: 'إكسترا نيوز', h: 'extranewsstream', c: 'eg', g: 'news' },
    { n: 'صدى البلد', h: 'baladtv', c: 'eg', g: 'general' },
    { n: 'MBC مصر', h: 'MBCMASRtv', c: 'eg', g: 'general' },
    { n: 'أون سبورت', h: 'ONTimeSports', c: 'eg', g: 'sports' },
    { n: 'النهار', h: 'alnahareg', c: 'eg', g: 'general' },
    { n: 'قناة مدرستنا', h: 'Madrasetnasecondary', c: 'eg', g: 'kids' },
    // ——— الأردن / لبنان / العراق / فلسطين
    { n: 'المملكة', h: 'AlMamlakaTV', c: 'jo', g: 'news' },
    { n: 'رؤيا', h: 'RoyaTV', c: 'jo', g: 'general' },
    { n: 'MTV لبنان', h: 'mtvlebanon', c: 'lb', g: 'general' },
    { n: 'الشرقية', h: 'alsharqiyatv', c: 'iq', g: 'general' },
    { n: 'العراقية الإخبارية', h: 'IMNchannel', c: 'iq', g: 'news' },
    { n: 'تلفزيون فلسطين', h: 'palestinetvchannel', c: 'ps', g: 'general' },
    // ——— اليمن / السودان / المغرب العربي
    { n: 'بلقيس', h: 'BelqeesTV', c: 'ye', g: 'news' },
    { n: 'سودانية 24', h: 'Sudania24TV', c: 'sd', g: 'general' },
    { n: 'ميدي 1 تيفي', h: 'medi1tv', c: 'ma', g: 'news' },
    { n: 'الشروق الجزائرية', h: 'Echourouk_news', c: 'dz', g: 'news' },
    { n: 'النهار الجزائرية', h: 'Ennahartvonline', c: 'dz', g: 'news' },
    { n: 'الوطنية التونسية', h: 'WataniaReplay', c: 'tn', g: 'general' },
    { n: 'ليبيا الأحرار', h: 'LibyaAlAhrarTV', c: 'ly', g: 'news' },
    // ——— تركيا
    { n: 'TRT عربي', h: 'TRTArabi', c: 'tr', g: 'news' },
    { n: 'TRT World', h: 'trtworld', c: 'tr', g: 'news' },
    // ——— الهند
    { n: 'India Today', h: 'IndiaToday', c: 'in_', g: 'news' },
    { n: 'NDTV 24x7', h: 'NDTV', c: 'in_', g: 'news' },
    { n: 'Aaj Tak (هندي)', h: 'aajtak', c: 'in_', g: 'news' },
    { n: 'ABP News (هندي)', h: 'ABPNEWS', c: 'in_', g: 'news' },
    { n: 'Zee News (هندي)', h: 'zeenews', c: 'in_', g: 'news' },
    { n: 'WION', h: 'WION', c: 'in_', g: 'news' },
    { n: 'Republic TV', h: 'RepublicWorld', c: 'in_', g: 'news' },
    { n: 'TV9 (تيلوغو)', h: 'tv9telugulive', c: 'in_', g: 'news' },
    { n: 'Asianet News (مالايالام)', h: 'asianetnews', c: 'in_', g: 'news' },
    { n: 'Manorama News (مالايالام)', h: 'manoramanews', c: 'in_', g: 'news' },
    { n: 'Polimer News (تاميل)', h: 'PolimerNews', c: 'in_', g: 'news' },
    { n: 'Star Sports', h: 'StarSportsIndia', c: 'in_', g: 'sports' },
    // ——— باكستان
    { n: 'Geo News (أردو)', h: 'GeoNews', c: 'pk', g: 'news' },
    { n: 'ARY News (أردو)', h: 'ArynewsTvofficial', c: 'pk', g: 'news' },
    { n: 'Dunya News (أردو)', h: 'DunyaNews', c: 'pk', g: 'news' },
    { n: 'Samaa TV (أردو)', h: 'Samaatv', c: 'pk', g: 'news' },
    { n: 'Express News (أردو)', h: 'ExpressNewspkofficial', c: 'pk', g: 'news' },
    { n: 'PTV Sports', h: 'PTVSPORTSOFFICIALpk', c: 'pk', g: 'sports' },
    // ——— بنغلاديش
    { n: 'Somoy TV (بنغالي)', h: 'somoynews360', c: 'bd', g: 'news' },
    { n: 'Jamuna TV (بنغالي)', h: 'JamunaTVbd', c: 'bd', g: 'news' },
    { n: 'Channel 24 (بنغالي)', h: 'Channel24Digital', c: 'bd', g: 'news' },
    { n: 'Ekattor TV (بنغالي)', h: 'EkattorTelevision', c: 'bd', g: 'news' },
    { n: 'Channel i (بنغالي)', h: 'ChanneliTv', c: 'bd', g: 'general' },
    // ——— الفلبين
    { n: 'GMA News (فلبيني)', h: 'gmanews', c: 'ph', g: 'news' },
    { n: 'ABS-CBN News (فلبيني)', h: 'ABSCBNNews', c: 'ph', g: 'news' },
    { n: 'Rappler', h: 'rappler', c: 'ph', g: 'news' },
    { n: 'PTV Philippines', h: 'ptvph', c: 'ph', g: 'general' },
    // ——— إندونيسيا / سريلانكا / نيبال
    { n: 'Kompas TV (إندونيسي)', h: 'kompastv', c: 'id_', g: 'news' },
    { n: 'CNN Indonesia', h: 'CNNIDOFFICIAL', c: 'id_', g: 'news' },
    { n: 'tvOne (إندونيسي)', h: 'tvOneNews', c: 'id_', g: 'news' },
    { n: 'Ada Derana (سنهالي)', h: 'adaderana', c: 'lk', g: 'news' },
    { n: 'Hiru News (سنهالي)', h: 'HiruNews', c: 'lk', g: 'news' },
    { n: 'Kantipur TV (نيبالي)', h: 'KantipurTVHD', c: 'np', g: 'news' },
    // ——— بريطانيا / أمريكا
    { n: 'Sky News', h: 'SkyNews', c: 'uk', g: 'news' },
    { n: 'BBC News', h: 'BBCNews', c: 'uk', g: 'news' },
    { n: 'ABC News Live', h: 'ABCNews', c: 'us', g: 'news' },
    { n: 'NBC News Now', h: 'NBCNews', c: 'us', g: 'news' },
    { n: 'CBS News', h: 'CBSNews', c: 'us', g: 'news' },
    { n: 'Bloomberg TV', h: 'markets', c: 'us', g: 'biz' },
    { n: 'CNBC', h: 'CNBC', c: 'us', g: 'biz' },
    // ——— فرنسا / ألمانيا / روسيا
    { n: 'فرانس 24 عربي', h: 'France24_ar', c: 'fr', g: 'news' },
    { n: 'France 24 English', h: 'France24_en', c: 'fr', g: 'news' },
    { n: 'euronews عربي', h: 'euronewsar', c: 'fr', g: 'news' },
    { n: 'DW عربية', h: 'dwarabia', c: 'de', g: 'news' },
    { n: 'DW News', h: 'dwnews', c: 'de', g: 'news' },
    { n: 'RT Arabic', h: 'RT_Arabicc', c: 'ru', g: 'news' },
    // ——— عالمية
    { n: 'الحرة', h: 'alhurra', c: 'intl', g: 'news' },
    { n: 'بي بي سي عربي', h: 'bbcnewsarabic', c: 'intl', g: 'news' },
    { n: 'CGTN Arabic', h: 'cgtnarabic', c: 'intl', g: 'news' },
    { n: 'ناشونال جيوغرافيك أبوظبي', h: 'NatGeoAD', c: 'intl', g: 'general' },
    { n: 'CNA (سنغافورة)', h: 'channelnewsasia', c: 'intl', g: 'news' },
    { n: 'Africanews', h: 'africanews', c: 'intl', g: 'news' },
    // ——— توسعة الإمارات (قنوات دبي وأبوظبي — الاحتياط منصتها الرسمية)
    { n: 'سما دبي', h: 'samadubaitv', c: 'ae', g: 'general', f: 'https://www.dubaiplus.net/web/epg?channel=702096936063' },
    { n: 'دبي ريسينغ', h: 'dubairacing', c: 'ae', g: 'sports', f: 'https://www.dubaiplus.net/web/epg?channel=702096936065' },
    { n: 'دبي ريسينغ 2', c: 'ae', g: 'sports', f: 'https://www.dubaiplus.net/web/epg?channel=702096936083' }, /* v-tv-dubaiplus-frame */
    { n: 'نور دبي', h: 'noordubaitv', c: 'ae', g: 'general', f: 'https://www.dubaiplus.net/web/epg?channel=702096936073' },
    { n: 'دبي ون (المنصة)', c: 'ae', g: 'general', f: 'https://www.dubaiplus.net/web/epg?channel=702096936069' },
    { n: 'دبي زمان (المنصة)', c: 'ae', g: 'general', f: 'https://www.dubaiplus.net/web/epg?channel=702096936071' },
    { n: 'قناة أبوظبي', h: 'AbuDhabiTV', c: 'ae', g: 'general', u: 'https://www.adtv.ae/live' },
    { n: 'الإمارات (المنصة)', u: 'https://www.adtv.ae/live', c: 'ae', g: 'general' },
    { n: 'ماجد للأطفال (المنصة)', u: 'https://www.adtv.ae/live', c: 'ae', g: 'kids' },
    { n: 'الظفرة', h: 'AlDhafraTV', c: 'ae', g: 'general' },
    { n: 'عجمان', h: 'AjmanTV', c: 'ae', g: 'general' },
    /* v-tv-fta (المالك ١٠–١١ ديسمبر: «قنوات mbc والقنوات الرياضيه الي في الإمارات وقنوات الإمارات كامله… فقط
       القنوات المفتوحه» ثمّ «كل القنوات الرياضية كل قنوات دبي كل قنوات الامارات»): لا يدخل إلّا بثّ رسميّ عامّ ردّ ٢٠٠ عند
       الفاحص الحقيقيّ. مجموعة دبي (Dubai+) وأبوظبي (ستارزبلاي) والكأس والسعودية الرياضية مقفولة اليوم برمز جلسة من
       منصّاتها (٤٠٣ بلا الرمز) — تشغيلها خارج منصّتها التفاف على القفل، فطريقها زرّ المنصّة الرسميّة لا مشغّلنا. */
    { n: 'الشلال', h: 'alShallal', c: 'ae', g: 'general' },
    { n: 'الشارقة للقرآن الكريم', h: 'sharjahQuran', c: 'ae', g: 'religion' },
    { n: 'الشرق الوثائقية', h: 'asharqDocumentary', c: 'ae', g: 'general' },
    { n: 'الشرق ديسكفري', h: 'asharqDiscovery', c: 'ae', g: 'general' },
    { n: 'المشهد', h: 'alMashhad', c: 'ae', g: 'news' },
    { n: 'MBC فارسي', h: 'mbcPersia', c: 'sa', g: 'general' },
    { n: 'MBC العراق', h: 'mbcIraq', c: 'iq', g: 'general' },
    // ——— توسعة السعودية
    { n: 'السعودية', h: 'SaudiChannelOne', c: 'sa', g: 'general' },
    { n: 'SBC', h: 'sbc_sa', c: 'sa', g: 'general' },
    { n: 'الثقافية السعودية', h: 'thaqafeyah', c: 'sa', g: 'general' },
    { n: 'العربية Business', h: 'AlArabiyaBusiness', c: 'ae', g: 'biz' }, /* v-tv-uae: العربية في دبي كقناتها الأمّ */
    // ——— توسعة مصر
    { n: 'MBC مصر (شاهد)', u: 'https://shahid.mbc.net/ar/live', c: 'eg', g: 'general' },
    { n: 'DMC', h: 'dmctveg', c: 'eg', g: 'general' },
    { n: 'الحياة', h: 'AlHayahTV', c: 'eg', g: 'general' },
    { n: 'المحور', h: 'MehwartvChannel', c: 'eg', g: 'general' },
    { n: 'TeN TV', h: 'TeNTVChannel', c: 'eg', g: 'general' },
    // ——— دينية إضافية
    { n: 'هدى TV', h: 'HudaTvChannel', c: 'sa', g: 'religion' },
    { n: 'اقرأ', h: 'iqraa', c: 'sa', g: 'religion' },
    { n: 'الرسالة', h: 'AlresalahTv', c: 'sa', g: 'religion' },
    // ——— أطفال إضافية
    { n: 'سبيستون', h: 'SpacetoonYouTube', c: 'intl', g: 'kids' },
    { n: 'طيور الجنة', h: 'toyoraljanahtv', c: 'jo', g: 'kids' },
    { n: 'طيور بيبي', h: 'ToyorBabyChannel', c: 'jo', g: 'kids' },
    // ——— توسعة الهند
    { n: 'Times Now', h: 'TimesNow', c: 'in_', g: 'news' },
    { n: 'CNN News18', h: 'CNNNews18', c: 'in_', g: 'news' },
    { n: 'CNBC TV18', h: 'CNBC-TV18', c: 'in_', g: 'biz' },
    { n: 'DD News', h: 'DDNews', c: 'in_', g: 'news' },
    { n: 'DD India', h: 'DDIndia', c: 'in_', g: 'news' },
    { n: 'Sun News (تاميل)', h: 'Sunnewstamil', c: 'in_', g: 'news' },
    { n: 'News18 (هندي)', h: 'News18India', c: 'in_', g: 'news' },
    // ——— توسعة باكستان
    { n: 'Hum News (أردو)', h: 'HumNewsPakistan', c: 'pk', g: 'news' },
    { n: 'Bol News (أردو)', h: 'BOLNetworkOfficial', c: 'pk', g: 'news' },
    { n: 'GNN (أردو)', h: 'GNNHDOfficial', c: 'pk', g: 'news' },
    { n: '92 News (أردو)', h: '92newshdTv', c: 'pk', g: 'news' },
    // ——— توسعة بنغلاديش
    { n: 'RTV (بنغالي)', h: 'RtvNews', c: 'bd', g: 'general' },
    { n: 'NTV (بنغالي)', h: 'NTVlatestnews', c: 'bd', g: 'news' },
    { n: 'DBC News (بنغالي)', h: 'dbcnews', c: 'bd', g: 'news' },
    // ——— توسعة الفلبين / نيبال / سريلانكا
    { n: 'UNTV (فلبيني)', h: 'UNTVNewsRescue', c: 'ph', g: 'news' },
    { n: 'News5 (فلبيني)', h: 'News5Everywhere', c: 'ph', g: 'news' },
    { n: 'Himalaya TV (نيبالي)', h: 'himalayatvnepal', c: 'np', g: 'news' },
    { n: 'News24 Nepal (نيبالي)', h: 'news24tvchannel', c: 'np', g: 'news' },
    { n: 'News 1st (سنهالي)', h: 'newsfirstsrilanka', c: 'lk', g: 'news' },
    // ——— توسعة تركيا
    { n: 'CNN Türk (تركي)', h: 'cnnturk', c: 'tr', g: 'news' },
    { n: 'Habertürk (تركي)', h: 'haberturktv', c: 'tr', g: 'news' },
    { n: 'A Haber (تركي)', h: 'ahaber', c: 'tr', g: 'news' },
    { n: 'Halk TV (تركي)', h: 'Halktvkanali', c: 'tr', g: 'news' },
    // ——— توسعة أوروبا/أمريكا/أستراليا
    { n: 'GB News', h: 'gbnewsonline', c: 'uk', g: 'news' },
    { n: 'ABC News Australia', h: 'abcnewsaustralia', c: 'uk', g: 'news' },
    { n: 'Fox News (مقاطع حية)', h: 'FoxNews', c: 'us', g: 'news' },
    { n: 'BFMTV (فرنسي)', h: 'BFMTV', c: 'fr', g: 'news' },
    { n: 'CNEWS (فرنسي)', h: 'CNEWS', c: 'fr', g: 'news' },
    { n: 'franceinfo (فرنسي)', h: 'franceinfo', c: 'fr', g: 'news' },
    { n: 'WELT (ألماني)', h: 'WELTVideoTV', c: 'de', g: 'news' },
    { n: 'tagesschau24 (ألماني)', h: 'tagesschau', c: 'de', g: 'news' },
    { n: 'Phoenix (ألماني)', h: 'phoenix', c: 'de', g: 'news' },
    // ——— أمريكا اللاتينية (إسباني)
    { n: 'Noticias Caracol (إسباني)', h: 'NoticiasCaracol', c: 'intl', g: 'news' },
    { n: 'Milenio (إسباني)', h: 'Milenio', c: 'intl', g: 'news' },
    { n: 'DW Español', h: 'dwespanol', c: 'intl', g: 'news' },
    // ——— السعودية (v659)
    { n: 'Al Arabiya English', h: 'AlArabiyaEnglish', c: 'sa', g: 'news' },
    // ——— قطر (v659)
    { n: 'العربي 2', h: 'alarabytv2', c: 'qa', g: 'news' },
    // ——— الكويت (v659)
    { n: 'Alrai', h: 'AlraiTube', c: 'kw', g: 'general' },
    { n: 'ch4teen', h: 'ch4teenTUB', c: 'kw', g: 'religion' },
    // ——— البحرين (v659)
    { n: 'Bahrain International TV', h: 'BahrainInternational', c: 'bh', g: 'general' },
    // ——— مصر (v659)
    { n: 'Alkofiya Live', h: 'AlkofiyaLive', c: 'eg', g: 'news' },
    { n: 'eXtra news', h: 'eXtranews', c: 'eg', g: 'news' },
    // ——— الأردن (v659)
    { n: 'Amman TV', h: 'AmmanTV', c: 'jo', g: 'general' },
    { n: 'Roya News', h: 'RoyaNews', c: 'jo', g: 'news' },
    // ——— لبنان (v659)
    { n: 'AL Jadeed', h: 'Aljadeedprograms', c: 'lb', g: 'general' },
    // ——— العراق (v659)
    { n: 'Payam TV', h: 'payamtvhd', c: 'iq', g: 'news' },
    { n: 'Shams TV', h: 'Shamsnewstv', c: 'iq', g: 'news' },
    { n: 'قناة دجلة الفضائية', h: 'DijlahTV', c: 'iq', g: 'news' },
    // ——— اليمن (v659)
    { n: 'Al-Sahat TV LIVE', h: 'al-sahattvlive6866', c: 'ye', g: 'religion' },
    // ——— المغرب (v659)
    { n: 'CHADA TV', h: 'chadatv', c: 'ma', g: 'general' },
    { n: 'Medi1TV Afrique', h: 'Medi1TVAfrique', c: 'ma', g: 'news' },
    { n: 'Arryadia TV', h: 'ArryadiaTv', c: 'ma', g: 'sports' },
    // ——— الجزائر (v659)
    { n: 'FAIRS TV', h: 'fairs-tv', c: 'dz', g: 'general' },
    { n: 'EL DJAZAIR N1 TV', h: 'eldjazairn1', c: 'dz', g: 'news' },
    { n: 'Echorouk News', h: 'Echourouk_news', c: 'dz', g: 'news' },
    // ——— تونس (v659)
    { n: 'Attessia TV', h: 'AttessiaTVOfficial', c: 'tn', g: 'general' },
    { n: 'Elhiwar Ettounsi', h: 'EttounsiaReplay', c: 'tn', g: 'general' },
    { n: 'IFM', h: 'RadioIfmTunisia', c: 'tn', g: 'general' },
    // ——— ليبيا (v659)
    { n: 'Libya One TV', h: 'LibyaOneTV', c: 'ly', g: 'general' },
    { n: 'Wasat TV', h: 'WasatTV', c: 'ly', g: 'general' },
    { n: 'قناة التناصح الفضائية', h: 'Al-Tanasuh-channel', c: 'ly', g: 'general' },
    { n: '218TV', h: '218tvNet', c: 'ly', g: 'news' },
    { n: 'تلفزيون المسار', h: 'almasartvlibya', c: 'ly', g: 'news' },
    // ——— تركيا (v659)
    { n: 'NOW', h: 'nowtvturkiye', c: 'tr', g: 'general' },
    { n: 'STAR TV', h: 'StarTVResmi', c: 'tr', g: 'general' },
    { n: '360 LIVE', h: '360LiveAdminTeam', c: 'tr', g: 'news' },
    { n: 'Akit TV', h: 'akittv', c: 'tr', g: 'news' },
    { n: 'DEHA TV', h: 'DEHATVpku', c: 'tr', g: 'news' },
    { n: 'EKOTÜRK TV', h: 'EKOTURKTV', c: 'tr', g: 'news' },
    // ——— الهند (v659)
    { n: 'OTV', h: 'otvodisha', c: 'in_', g: 'general' },
    { n: '99tv Live', h: '99tvlive56', c: 'in_', g: 'news' },
    { n: 'Business Today', h: 'BusinessToday', c: 'in_', g: 'news' },
    { n: 'HMtv LIVE', h: 'kilsy183relatos06', c: 'in_', g: 'news' },
    { n: 'News 24', h: 'News24thinkfirst', c: 'in_', g: 'news' },
    { n: 'News Live', h: 'NewsLiveTVofficial', c: 'in_', g: 'news' },
    { n: 'News Nation', h: 'NewsNationTV', c: 'in_', g: 'news' },
    { n: 'REPORTER LIVE', h: 'reporterlive', c: 'in_', g: 'news' },
    { n: 'Sun News', h: 'Sunnewstamil', c: 'in_', g: 'news' },
    { n: 'dnn live', h: 'dnnlive3851', c: 'in_', g: 'news' },
    { n: 'zoom', h: 'zoomtv', c: 'in_', g: 'news' },
    { n: 'JOY TV - ஜாய் டிவி', h: 'joytvchennai', c: 'in_', g: 'religion' },
    // ——— باكستان (v659)
    { n: 'ABN NEWS', h: 'abnnewspk', c: 'pk', g: 'news' },
    { n: 'ARY News', h: 'ArynewsTvofficial', c: 'pk', g: 'news' },
    { n: 'Aaj News', h: 'aajtvofficial', c: 'pk', g: 'news' },
    { n: 'Aik News', h: 'AikNews_', c: 'pk', g: 'news' },
    { n: 'BOL News', h: 'BOLNewsofficial', c: 'pk', g: 'news' },
    { n: 'GTV NETWORK HD', h: 'GTVNewsHD', c: 'pk', g: 'news' },
    // ——— بنغلاديش (v659)
    { n: 'Rtv Live', h: 'RtvLiveBD', c: 'bd', g: 'general' },
    { n: 'ATN News Live', h: 'ATNNewsLive', c: 'bd', g: 'news' },
    { n: 'Bayanno TV', h: 'BayannoTelevision', c: 'bd', g: 'news' },
    { n: 'Desh TV LIVE', h: 'livedeshtv', c: 'bd', g: 'news' },
    { n: 'Ekattor TV', h: 'EkattorTelevision', c: 'bd', g: 'news' },
    // ——— الفلبين (v659)
    { n: 'DZMM Teleradyo', h: 'DZMMTeleRadyo_MSPC', c: 'ph', g: 'news' },
    { n: 'One PH', h: 'OnePHonCignal', c: 'ph', g: 'news' },
    { n: 'PTV 4', h: 'ptv4377', c: 'ph', g: 'news' },
    { n: 'rng luzon', h: 'rngluzon', c: 'ph', g: 'news' },
    // ——— إندونيسيا (v659)
    { n: 'Nusantara TV', h: 'NusantaraTVOfficial', c: 'id_', g: 'general' },
    { n: 'ANTV Official', h: 'ANTV_Official', c: 'id_', g: 'news' },
    { n: 'BeritaSatu', h: 'BeritaSatuChannel', c: 'id_', g: 'news' },
    { n: 'METRO GLOBE NETWORK', h: 'metroglobenetwork', c: 'id_', g: 'news' },
    { n: 'METRO TV', h: 'metrotvnews', c: 'id_', g: 'news' },
    { n: 'Official iNews', h: 'OfficialiNews', c: 'id_', g: 'news' },
    { n: 'Sin Po tv', h: 'sinpotv', c: 'id_', g: 'news' },
    // ——— سريلانكا (v659)
    { n: 'Siyasa TV', h: 'siyasatv8608', c: 'lk', g: 'general' },
    { n: 'TNL Tv', h: 'tnltvsrilanka', c: 'lk', g: 'general' },
    { n: 'UTV HD', h: 'UTVHDLK', c: 'lk', g: 'general' },
    { n: 'Gaja TV Live', h: 'GajaTVLIVE', c: 'lk', g: 'sports' },
    // ——— نيبال (v659)
    { n: 'Anews Nepal', h: 'anewsnepal', c: 'np', g: 'news' },
    { n: 'Avenues Khabar', h: 'avenueskhabar', c: 'np', g: 'news' },
    { n: 'Bhadagaun TV HD', h: 'bhadagauntelevision2432', c: 'np', g: 'news' },
    { n: 'Galaxy 4K', h: 'Galaxy4K', c: 'np', g: 'news' },
    { n: 'Global TV HD', h: 'GlobalTVHD', c: 'np', g: 'news' },
    { n: 'Mountain TV', h: 'MountainTVOfficial', c: 'np', g: 'news' },
    { n: 'Sutra TV HD', h: 'sutratvhd', c: 'np', g: 'news' },
    { n: 'TV Today HD', h: 'TVTodayHD', c: 'np', g: 'news' },
    // ——— أمريكا (v659)
    { n: 'ALF', h: 'ALFtvOfficial', c: 'us', g: 'general' },
    { n: 'ATV', h: 'ATVofficialchannel', c: 'us', g: 'general' },
    { n: 'DTV', h: 'reddtvbolivia', c: 'us', g: 'general' },
    { n: 'JTV', h: 'JTVjewelry', c: 'us', g: 'general' },
    { n: 'TBS', h: 'TBS', c: 'us', g: 'general' },
    { n: 'Nick Jr.', h: 'nickjr', c: 'us', g: 'kids' },
    { n: 'Nickelodeon', h: 'Nickelodeon', c: 'us', g: 'kids' },
    { n: 'Nicktoons', h: 'Nicktoons', c: 'us', g: 'kids' },
    { n: 'Amu TV', h: 'amutv6211', c: 'us', g: 'news' },
    { n: 'Arirang TV', h: 'KOREAarirangTV', c: 'us', g: 'news' },
    { n: 'CNN', h: 'CNN', c: 'us', g: 'news' },
    { n: 'MS NOW', h: 'msnow', c: 'us', g: 'news' },
    { n: 'Reuters', h: 'Reuters', c: 'us', g: 'news' },
    { n: 'TBN24', h: 'Tbn24usa', c: 'us', g: 'news' },
    { n: 'ሀገሬ ቴሌቪዥን Hagerie TV', h: 'hagerietv', c: 'us', g: 'news' },
    { n: 'Newsmax', h: 'NewsmaxTV', c: 'us', g: 'religion' },
    { n: 'ESPN', h: 'espn', c: 'us', g: 'sports' },
    { n: 'Golf Channel', h: 'GolfChannel', c: 'us', g: 'sports' },
    // ——— فرنسا (v659)
    { n: 'AFP', h: 'AFPfr', c: 'fr', g: 'news' },
    { n: 'Africa 24', h: 'Africa24tv', c: 'fr', g: 'news' },
    { n: 'BFM VAR', h: 'BFMToulonVar', c: 'fr', g: 'news' },
    { n: 'LCI', h: 'LCI', c: 'fr', g: 'news' },
    { n: 'Eurosport', h: 'EurosportFrance', c: 'fr', g: 'sports' },
    // ——— ألمانيا (v659)
    { n: 'Mv1', h: 'TTVMv1', c: 'de', g: 'general' },
    { n: 'Meydan TV', h: 'MeydanTelevision', c: 'de', g: 'news' },
    // ——— روسيا (v659)
    { n: 'Red TV', h: 'redtvlebanon', c: 'ru', g: 'general' },
    { n: 'Oplot', h: 'oplot5736', c: 'ru', g: 'news' },
    // ——— أفغانستان (v659)
    { n: '1tv Live', h: 'GPB1tvLive', c: 'af', g: 'general' },
    { n: 'ASR LIVE TV', h: 'ASRLIVETV', c: 'af', g: 'general' },
    // ——— أرمينيا (v659)
    { n: 'ARMA TV', h: 'ARMATV-38', c: 'am', g: 'general' },
    { n: 'BAC TV', h: 'cbsmediapodicast', c: 'am', g: 'news' },
    // ——— الأرجنتين (v659)
    { n: 'C5N', h: 'c5n', c: 'ar_', g: 'news' },
    { n: 'CINCO TV', h: 'CINCO_TV', c: 'ar_', g: 'news' },
    { n: 'Canal 26', h: 'canal26', c: 'ar_', g: 'news' },
    { n: 'Crónica TV', h: 'cronicatv', c: 'ar_', g: 'news' },
    { n: 'El Destape', h: 'ElDestapeTV', c: 'ar_', g: 'news' },
    { n: 'El Once TV', h: 'ElOnceTvSalta', c: 'ar_', g: 'news' },
    { n: 'Fenix TV', h: 'fenixtelevizija', c: 'ar_', g: 'news' },
    { n: 'FOX Sports', h: 'foxsports', c: 'ar_', g: 'sports' },
    // ——— النمسا (v659)
    { n: 'OE24.TV', h: 'oe24TV', c: 'at', g: 'news' },
    { n: 'K19', h: 'K19at', c: 'at', g: 'sports' },
    // ——— أستراليا (v659)
    { n: 'Live 10HD', h: 'live10hd87', c: 'au', g: 'news' },
    // ——— أذربيجان (v659)
    { n: 'ARB TV', h: 'ARBTVAZ', c: 'az', g: 'general' },
    { n: 'APA TV', h: 'APATVOfficial', c: 'az', g: 'news' },
    { n: 'AnewZ', h: 'AnewZ_TV', c: 'az', g: 'news' },
    { n: 'Baku TV', h: 'bakutv', c: 'az', g: 'news' },
    { n: 'Media Turk TV', h: 'MediaTurkTV', c: 'az', g: 'news' },
    { n: 'Xəzər Xəbər', h: 'KhazarNews', c: 'az', g: 'news' },
    // ——— بلجيكا (v659)
    { n: 'KETNET', h: 'ketnet', c: 'be', g: 'general' },
    { n: 'LN24', h: 'LesNews24', c: 'be', g: 'news' },
    // ——— بلغاريا (v659)
    { n: 'Bulgaria ON AIR', h: 'bulgariaonair', c: 'bg', g: 'news' },
    { n: 'PIK TV', h: 'piktv1281', c: 'bg', g: 'news' },
    // ——— بوليفيا (v659)
    { n: 'ATB', h: 'atb', c: 'bo', g: 'general' },
    { n: 'CTV LIVE', h: 'ctvlive-wi5go', c: 'bo', g: 'general' },
    { n: 'SNTV LIVE', h: 'shreyananiyoutube7036', c: 'bo', g: 'news' },
    { n: 'FTV', h: 'FTVBiH', c: 'bo', g: 'sports' },
    // ——— البرازيل (v659)
    { n: 'SIC TV Channel', h: 'CanalSICTV', c: 'br', g: 'general' },
    { n: 'TV Aratu', h: 'TVAratuOficial', c: 'br', g: 'general' },
    { n: 'BR8 LIVE TV', h: 'br8livetv122', c: 'br', g: 'news' },
    { n: 'MAR TV', h: 'martv2548', c: 'br', g: 'news' },
    { n: 'SBT News', h: 'SBTNews', c: 'br', g: 'news' },
    // ——— كندا (v659)
    { n: 'CBC News', h: 'CBCNews', c: 'ca', g: 'news' },
    { n: 'CP24', h: 'CP24', c: 'ca', g: 'news' },
    { n: 'Global News', h: 'globalnews', c: 'ca', g: 'news' },
    { n: 'LCN LIVE', h: 'lcnlive9386', c: 'ca', g: 'news' },
    { n: 'Miracle Channel Official', h: 'MiracleChannelOfficial', c: 'ca', g: 'news' },
    { n: 'TAG TV', h: 'TAGTVCanadaUSA', c: 'ca', g: 'news' },
    { n: 'TV Punjab', h: 'TvPunjab', c: 'ca', g: 'news' },
    // ——— سويسرا (v659)
    { n: 'Blick', h: 'BlickTube', c: 'ch', g: 'general' },
    { n: 'REGA-TV', h: 'rega-tv-fr', c: 'ch', g: 'general' },
    // ——— تشيلي (v659)
    { n: 'TVN', h: 'TVN_Chile', c: 'cl', g: 'general' },
    { n: 'ADN TV', h: 'ADNPodcastOfficial', c: 'cl', g: 'news' },
    { n: 'CNN Chile', h: 'cnnchile', c: 'cl', g: 'news' },
    { n: 'El Tipógrafo', h: 'diarioeltipografo', c: 'cl', g: 'news' },
    { n: 'Turno', h: 'turnoenvivo', c: 'cl', g: 'news' },
    // ——— الكاميرون (v659)
    { n: 'ABC Amba TV', h: 'ABCAmbaTV', c: 'cm', g: 'news' },
    { n: 'INFOTV', h: 'infotv858', c: 'cm', g: 'news' },
    // ——— الصين (v659)
    { n: 'CGTN', h: 'cgtn', c: 'cn', g: 'news' },
    { n: 'CCTV中国中央电视台', h: 'CCTV', c: 'cn', g: 'sports' },
    // ——— كولومبيا (v659)
    { n: 'CABLENOTICIAS', h: 'cablenoticias', c: 'co', g: 'news' },
    { n: 'EL TIEMPO', h: 'ElTiempo', c: 'co', g: 'news' },
    { n: 'El Gen Caribe', h: 'ElGenCaribe', c: 'co', g: 'news' },
    { n: 'NTN24', h: 'ntn24', c: 'co', g: 'news' },
    { n: 'Noticias RCN', h: 'NoticiasRCN', c: 'co', g: 'news' },
    { n: 'Noticiero 90 Minutos', h: 'Noti90Minutos', c: 'co', g: 'news' },
    { n: 'Tv Norte Noticias', h: 'tvnortenoticias5955', c: 'co', g: 'news' },
    // ——— التشيك (v659)
    { n: 'A11 Live', h: 'a11live7', c: 'cz', g: 'general' },
    { n: 'CMS TV', h: 'cmstv9742', c: 'cz', g: 'general' },
    { n: 'Polar', h: 'polar2', c: 'cz', g: 'general' },
    { n: 'CNN Prima NEWS', h: 'CNNPrimaNEWSCZ', c: 'cz', g: 'news' },
    { n: 'V.O.X. TV', h: 'VOXTVCZ', c: 'cz', g: 'news' },
    { n: 'ČT24', h: 'CT24zive', c: 'cz', g: 'news' },
    // ——— الدنمارك (v659)
    { n: 'TV KANT', h: 'tv-kant', c: 'dk', g: 'general' },
    // ——— الدومينيكان (v659)
    { n: 'El Nuevo Diario TV', h: 'ElNuevoDiariodr', c: 'do', g: 'news' },
    // ——— الإكوادور (v659)
    { n: 'TELESUCESOS HD', h: 'TELESUCESOSHD', c: 'ec', g: 'general' },
    { n: 'CORAPE Digital TV', h: 'CORAPEDigitalTV', c: 'ec', g: 'news' },
    // ——— إسبانيا (v659)
    { n: 'TRECE', h: 'TRECE_es', c: 'es', g: 'general' },
    { n: '101TV MALAGA', h: '101TvMalagaMlg', c: 'es', g: 'news' },
    { n: 'BDN Live', h: 'bdnlive4659', c: 'es', g: 'news' },
    { n: 'Canal Red', h: 'canalredtv', c: 'es', g: 'news' },
    { n: 'Córdoba TV', h: 'cordobatvonline', c: 'es', g: 'news' },
    { n: 'EDA', h: 'EDA2012-', c: 'es', g: 'news' },
    { n: 'EL PAÍS', h: 'elpais', c: 'es', g: 'news' },
    { n: 'Malaga 24h', h: 'Malaga24h', c: 'es', g: 'news' },
    // ——— إثيوبيا (v659)
    { n: 'Bst Live Tv', h: 'BSTLIVETV', c: 'et', g: 'general' },
    { n: 'OBN TV', h: 'obntv654', c: 'et', g: 'news' },
    // ——— فنلندا (v659)
    { n: 'MTV Uutiset', h: 'mtv_uutiset', c: 'fi', g: 'news' },
    { n: 'Posi Tv', h: 'positvfi', c: 'fi', g: 'news' },
    // ——— جورجيا (v659)
    { n: 'Euronews Georgia', h: 'euronewsgeorgia', c: 'ge', g: 'news' },
    { n: 'NWBC Live', h: 'nwbclive6780', c: 'ge', g: 'news' },
    { n: 'TV Georgian Times', h: 'TVGeorgianTimes', c: 'ge', g: 'news' },
    // ——— غانا (v659)
    { n: 'Adom TV', h: 'AdomTVGH', c: 'gh', g: 'general' },
    { n: 'ABC News GH', h: 'abcnewsgh', c: 'gh', g: 'news' },
    { n: 'GBC News', h: 'GBCNewsroom', c: 'gh', g: 'news' },
    // ——— اليونان (v659)
    { n: 'Pronews TV', h: 'pronewstv', c: 'gr', g: 'news' },
    { n: 'TRT Live', h: 'halkuu_mod', c: 'gr', g: 'news' },
    // ——— هونغ كونغ (v659)
    { n: 'TVB NEWS Official 無綫新聞', h: 'tvbnewsofficial', c: 'hk', g: 'news' },
    // ——— كرواتيا (v659)
    { n: 'Kanal Ri', h: 'kanalri7051', c: 'hr', g: 'general' },
    { n: 'NOVA TV', h: 'NOVATVHRV', c: 'hr', g: 'general' },
    { n: 'STV LIVE', h: 'skalatvinfo', c: 'hr', g: 'general' },
    { n: 'Trend TV', h: 'TrendTV_ke', c: 'hr', g: 'general' },
    // ——— المجر (v659)
    { n: 'Hír TV', h: 'HIRTVvideok', c: 'hu', g: 'news' },
    // ——— أيرلندا (v659)
    { n: 'Cúla4', h: 'Cula4', c: 'ie', g: 'kids' },
    { n: 'RTÉ News', h: 'rtenews', c: 'ie', g: 'news' },
    // ——— إسرائيل (v659)
    { n: 'ISRAEL PARS TV', h: 'israelparstv8294', c: 'il', g: 'news' },
    { n: 'TV7 Israel News', h: 'tv7israelnews', c: 'il', g: 'news' },
    { n: 'i24NEWS Arabic', h: 'i24NEWS_AR', c: 'il', g: 'news' },
    { n: 'i24NEWS עברית', h: 'i24NEWS_HE', c: 'il', g: 'news' },
    { n: 'ynet', h: 'ynetofficial', c: 'il', g: 'news' },
    // ——— إيطاليا (v659)
    { n: 'Lira Tv', h: 'LiraTvmadrid', c: 'it', g: 'news' },
    { n: 'TCF TV', h: 'tcftvmessina', c: 'it', g: 'news' },
    { n: 'Tgcom24', h: 'tgcom24', c: 'it', g: 'news' },
    // ——— اليابان (v659)
    { n: 'ABEMAニュース【公式】', h: 'News_ABEMA', c: 'jp', g: 'kids' },
    { n: 'MBS NEWS', h: 'mbsnews', c: 'jp', g: 'news' },
    { n: 'NBC長崎放送', h: 'NBCnagasaki', c: 'jp', g: 'news' },
    // ——— كينيا (v659)
    { n: 'GBS Live', h: 'pawangarg-134', c: 'ke', g: 'general' },
    { n: 'GTN TV', h: 'gtntv254', c: 'ke', g: 'general' },
    { n: 'K24 LIVE', h: 'k24live25', c: 'ke', g: 'general' },
    { n: 'KASS TV LIVE', h: 'kasstvlive', c: 'ke', g: 'general' },
    { n: 'MERU TV', h: 'merutv6412', c: 'ke', g: 'general' },
    { n: 'RIRI TV OFFICIAL', h: 'riritvofficial4486', c: 'ke', g: 'general' },
    // ——— كوريا الجنوبية (v659)
    { n: 'ENA 이엔에이', h: 'channel_ena', c: 'kr', g: 'general' },
    { n: 'KTV 국민방송', h: 'KTV_korea', c: 'kr', g: 'general' },
    { n: 'KFN', h: 'kfnmaniagoon', c: 'kr', g: 'news' },
    { n: 'SBS 뉴스', h: 'sbsnews8', c: 'kr', g: 'news' },
    { n: 'YTN', h: 'ytnnews24', c: 'kr', g: 'news' },
    // ——— كازاخستان (v659)
    { n: 'KTK TV', h: 'KTKTVchannel', c: 'kz', g: 'general' },
    { n: 'Khabar & LIVE', h: 'khabarandlive', c: 'kz', g: 'general' },
    // ——— المكسيك (v659)
    { n: 'NMás', h: 'nmas', c: 'mx', g: 'news' },
    { n: 'Vibe Tv LIVE', h: 'vibetvlive4677', c: 'mx', g: 'news' },
    // ——— ماليزيا (v659)
    { n: 'TVS', h: 'tvsarawak122', c: 'my', g: 'general' },
    { n: 'Astro Ceria', h: 'astroceria', c: 'my', g: 'kids' },
    { n: 'Astro 本地圈', h: 'astrobdq', c: 'my', g: 'kids' },
    { n: 'Astro AWANI', h: 'astroawani', c: 'my', g: 'news' },
    { n: 'Berita RTM', h: 'BeritaRTMBES', c: 'my', g: 'news' },
    // ——— نيجيريا (v659)
    { n: 'TVC', h: 'TVCEntertainment', c: 'ng', g: 'general' },
    { n: 'ABN TV', h: 'abnonlinetv', c: 'ng', g: 'news' },
    { n: 'Ait Lagos', h: 'AitLagos', c: 'ng', g: 'news' },
    { n: 'NTA Live', h: 'NTALive', c: 'ng', g: 'news' },
    // ——— هولندا (v659)
    { n: 'AT5', h: 'AT5', c: 'nl', g: 'general' },
    { n: 'RTL Z', h: 'RTLZNieuws', c: 'nl', g: 'news' },
    // ——— النرويج (v659)
    { n: 'TVModum', h: 'tvmodum2307', c: 'no', g: 'general' },
    { n: 'NRK Super', h: 'nrksuper', c: 'no', g: 'kids' },
    { n: 'V Sport Live', h: 'VSportLive-y4z', c: 'no', g: 'sports' },
    // ——— نيوزيلندا (v659)
    { n: 'FACE HD TV', h: 'FACEHDTV', c: 'nz', g: 'general' },
    { n: 'RNZ', h: 'rnznewzealand', c: 'nz', g: 'news' },
    // ——— بولندا (v659)
    { n: 'Super Express', h: 'SuperExpressOfficial', c: 'pl', g: 'news' },
    { n: 'TVP WORLD', h: 'TVPWorld', c: 'pl', g: 'news' },
    { n: 'TVP Wilno', h: 'TVP-Wilno', c: 'pl', g: 'news' },
    { n: 'tvn24', h: 'TVN24', c: 'pl', g: 'news' },
    // ——— البرتغال (v659)
    { n: 'tvi live', h: 'tvilive4383', c: 'pt', g: 'general' },
    { n: 'A BOLA', h: 'ABOLA_PT', c: 'pt', g: 'sports' },
    { n: 'FUEL TV', h: 'fueltv5902', c: 'pt', g: 'sports' },
    // ——— باراغواي (v659)
    { n: 'ABC TV Paraguay', h: 'ABCParaguay', c: 'py', g: 'news' },
    { n: 'NPY', h: 'NPYTV', c: 'py', g: 'news' },
    { n: 'Oviedo Press', h: 'OviedoPress', c: 'py', g: 'news' },
    { n: 'Ñanduti', h: 'nanduti1020', c: 'py', g: 'news' },
    // ——— رومانيا (v659)
    { n: 'Romania TV', h: 'RomaniaTVOFICIAL', c: 'ro', g: 'general' },
    { n: 'TVR', h: 'TVRcanaluloficial', c: 'ro', g: 'general' },
    { n: 'a7tv', h: 'a7tvlive', c: 'ro', g: 'general' },
    { n: 'Aleph News', h: 'AlephNewsOfficial', c: 'ro', g: 'news' },
    { n: 'Antena 3 CNN', h: 'Antena3CNN', c: 'ro', g: 'news' },
    { n: 'Euronews Romania', h: 'euronewsro', c: 'ro', g: 'news' },
    { n: 'Observator News', h: 'ObservatorTV', c: 'ro', g: 'news' },
    // ——— صربيا (v659)
    { n: 'HYPE TV', h: 'hypetvrs', c: 'rs', g: 'general' },
    { n: 'Hype .2', h: 'hype.2118', c: 'rs', g: 'general' },
    { n: 'Dexy TV', h: 'dexytv8278', c: 'rs', g: 'kids' },
    { n: 'Informer', h: 'InformerTelevizija', c: 'rs', g: 'news' },
    { n: 'Kurir', h: 'kurir', c: 'rs', g: 'news' },
    // ——— السويد (v659)
    { n: 'TV4', h: 'tv4', c: 'se', g: 'general' },
    { n: 'Aftonbladet', h: 'aftonbladettv', c: 'se', g: 'news' },
    { n: 'Expressen', h: 'Expressen', c: 'se', g: 'news' },
    // ——— سنغافورة (v659)
    { n: 'CNA', h: 'channelnewsasia', c: 'sg', g: 'news' },
    // ——— السنغال (v659)
    { n: '313 DIGITAL', h: '313DigitalTV', c: 'sn', g: 'news' },
    { n: 'Bantamba TV', h: 'BantambaTV', c: 'sn', g: 'news' },
    { n: 'Prestige Thies', h: 'prestigethies', c: 'sn', g: 'news' },
    { n: 'PublicSn TV', h: 'PublicSNTv', c: 'sn', g: 'news' },
    { n: 'Sunugal 24', h: 'Sunugal24TV', c: 'sn', g: 'news' },
    // ——— تايلاند (v659)
    { n: 'mcu tv live', h: 'mcutvlive1678', c: 'th', g: 'general' },
    { n: 'ช่อง one31', h: 'one31official', c: 'th', g: 'general' },
    { n: 'News1', h: 'NEWS1VDO', c: 'th', g: 'news' },
    { n: 'TOP NEWS LIVE', h: 'TOPNEWSLIVE77', c: 'th', g: 'news' },
    // ——— تايوان (v659)
    { n: 'TVBS NEWS', h: 'TVBSNEWS01', c: 'tw', g: 'news' },
    { n: 'udn live', h: 'udnlive4563', c: 'tw', g: 'news' },
    { n: '台視新聞 TTV NEWS', h: 'TTV_NEWS', c: 'tw', g: 'news' },
    // ——— تنزانيا (v659)
    { n: 'Dodoma Tv', h: 'dodomatv', c: 'tz', g: 'general' },
    // ——— أوكرانيا (v659)
    { n: 'FREEДOM. LIVE', h: 'FREEDOM_LIVE', c: 'ua', g: 'news' },
    { n: 'TSN', h: 'TSN_Sports', c: 'ua', g: 'news' },
    // ——— أوغندا (v659)
    { n: 'ACW UG TV LIVE', h: 'ACWUGTV-live', c: 'ug', g: 'general' },
    { n: 'BBS TV', h: 'bbstv5261', c: 'ug', g: 'general' },
    { n: 'BTM LIVE', h: 'BTMlive2023', c: 'ug', g: 'general' },
    { n: 'KBS TV', h: 'KBSTV.COLOMBO', c: 'ug', g: 'general' },
    // ——— أوزبكستان (v659)
    { n: '8TV 八度空间', h: '8TVAddicts', c: 'uz', g: 'general' },
    { n: 'Mimi TV', h: 'MimiTV-11', c: 'uz', g: 'kids' },
    // ——— فنزويلا (v659)
    { n: 'IVC live', h: 'ivclive2669', c: 've', g: 'general' },
    { n: 'TRP Live', h: 'Trplivesanchore', c: 've', g: 'general' },
    // ——— فيتنام (v659)
    { n: 'HTV3', h: 'HCMC-HTV3', c: 'vn', g: 'general' },
    { n: 'VTV6', h: 'vtv6589', c: 'vn', g: 'sports' },
    // ——— جنوب أفريقيا (v659)
    { n: 'Kiddiwinks', h: 'KiddiwinksSA', c: 'za', g: 'kids' },
    { n: 'BRICS AFRICA CHANNEL', h: 'tvbricsafrica', c: 'za', g: 'news' },
    { n: 'Kruiskyk', h: 'Kruiskyk', c: 'za', g: 'news' },
    { n: 'Newzroom Afrika', h: 'newzroomafrika405', c: 'za', g: 'news' },
    { n: 'SABC News', h: 'sabcdigitalnews', c: 'za', g: 'news' },
    { n: 'eNews Channel Africa', h: 'eNCALabs', c: 'za', g: 'news' },
    { n: 'Gallop TV', h: 'GallopTVza', c: 'za', g: 'sports' },
  ];

  /* منصات رسمية — تفتح بتطبيقها/موقعها الرسمي بحساب المستخدم نفسه.
   * القيمة: قنوات الاشتراك والقنوات التي لا تبث يوتيوب (دراما MBC، دبي ون...) */
  var TV_PLATFORMS = [
    { n: 'شاهد', d: 'كل قنوات MBC مباشر', u: 'https://shahid.mbc.net/ar/live', i: '🎬' },
    { n: 'دبي+', d: 'كل قنوات دبي مباشر', u: 'https://www.dubaiplus.net/', f: 'https://www.dubaiplus.net/web/epg', i: '🏙️' }, /* v-tv-fta: عوان صارت Dubai+ (يناير ٢٠٢٦)؛ v-tv-dubaiplus-frame: يُفتح داخل القسم */
    { n: 'ADtv', d: 'قنوات أبوظبي وماجد', u: 'https://www.starzplay.com', i: '🦅' }, /* v-tv-fta: تطبيق ADtv أُغلق ٣٠ نوفمبر ٢٠٢٥ وقنواته مجّانًا على ستارزبلاي */
    { n: 'TOD', d: 'beIN باشتراكك', u: 'https://www.tod.tv', i: '⚽' },
    { n: 'روتانا+', d: 'قنوات روتانا', u: 'https://rotanaplus.net', i: '🎵' },
    { n: 'نتفلكس', d: 'باشتراكك', u: 'https://www.netflix.com', i: '🍿' },
    { n: 'OSN+', d: 'باشتراكك', u: 'https://www.osnplus.com', i: '📀' },
    { n: 'ستارزبلاي', d: 'باشتراكك', u: 'https://www.starzplay.com', i: '⭐' },
  ];


  /* v660: الاسم اللاتيني للقنوات عربيّة الاسم — يُعرض لكلّ لغة عدا العربية. */
  var TV_EN = {
    "سكاي نيوز عربية": "Sky News Arabia",
    "العربية": "Al Arabiya",
    "الحدث": "Al Hadath",
    "تلفزيون دبي": "Dubai TV",
    "قناة الشارقة": "Sharjah TV",
    "أبوظبي الرياضية": "Abu Dhabi Sports",
    "دبي الرياضية": "Dubai Sports",
    "دبي الرياضية 2": "Dubai Sports 2",
    "الشارقة الرياضية": "Sharjah Sports",
    "الشرق للأخبار": "Asharq News",
    "الشرق بلومبرغ": "Asharq Business with Bloomberg",
    "الإخبارية": "Al Ekhbariya",
    "قناة القرآن الكريم — مكة": "Quran TV — Makkah",
    "قناة السنة النبوية — المدينة": "Sunnah TV — Madinah",
    "روتانا خليجية": "Rotana Khalijia",
    "العربية الحدث السعودي": "Al Hadath Saudi",
    "الجزيرة": "Al Jazeera",
    "الجزيرة مباشر": "Al Jazeera Mubasher",
    "الجزيرة الإنجليزية": "Al Jazeera English",
    "قطر التلفزيون": "Qatar TV",
    "الكأس الرياضية": "Alkass Sports",
    "تلفزيون الكويت": "Kuwait TV",
    "تلفزيون البحرين": "Bahrain TV",
    "عُمان التلفزيون": "Oman TV",
    "القاهرة الإخبارية": "Al Qahera News",
    "إكسترا نيوز": "Extra News",
    "صدى البلد": "Sada El Balad",
    "أون سبورت": "ON Sport",
    "النهار": "Al Nahar",
    "قناة مدرستنا": "Madrasatna TV",
    "المملكة": "Al Mamlaka TV",
    "رؤيا": "Roya TV",
    "الجديد": "Al Jadeed",
    "الشرقية": "Al Sharqiya",
    "العراقية الإخبارية": "Al Iraqiya News",
    "تلفزيون فلسطين": "Palestine TV",
    "بلقيس": "Belqees TV",
    "سودانية 24": "Sudania 24",
    "ميدي 1 تيفي": "Medi 1 TV",
    "الشروق الجزائرية": "Echorouk TV",
    "النهار الجزائرية": "Ennahar TV",
    "الوطنية التونسية": "El Watania 1",
    "ليبيا الأحرار": "Libya Al Ahrar",
    "فرانس 24 عربي": "France 24 Arabic",
    "الحرة": "Alhurra",
    "بي بي سي عربي": "BBC Arabic",
    "ناشونال جيوغرافيك أبوظبي": "National Geographic Abu Dhabi",
    "سما دبي": "Sama Dubai",
    "دبي ريسينغ": "Dubai Racing",
    "دبي ريسينغ 2": "Dubai Racing 2",
    "نور دبي": "Noor Dubai",
    "دبي ون (المنصة)": "Dubai One",
    "دبي زمان (المنصة)": "Dubai Zaman",
    "قناة أبوظبي": "Abu Dhabi TV",
    "الإمارات (المنصة)": "Emarat TV",
    "ماجد للأطفال (المنصة)": "Majid Kids TV",
    "الشلال": "Al Shallal TV",
    "الشارقة للقرآن الكريم": "Sharjah Quran TV",
    "الشرق الوثائقية": "Asharq Documentary",
    "الشرق ديسكفري": "Asharq Discovery",
    "المشهد": "Al Mashhad",
    "MBC فارسي": "MBC Persia",
    "MBC العراق": "MBC Iraq",
    "الظفرة": "Al Dhafra TV",
    "عجمان": "Ajman TV",
    "الوسطى": "Al Wousta TV",
    "الشارقة 2": "Sharjah 2", /* v-i18n-14: كانا يظهران بالعربيّة في كلّ اللغات */
    "الفجيرة": "Fujairah TV",
    "الشرقية من كلباء": "Al Sharqiya from Kalba",
    "برامج العربية": "Al Arabiya Programs",
    "السعودية": "Saudi TV",
    "الثقافية السعودية": "Saudi Al Thaqafiya",
    "الحياة": "Al Hayah TV",
    "المحور": "Al Mehwar TV",
    "الحدث اليوم": "Al Hadath Al Youm",
    "اقرأ": "Iqraa TV",
    "الرسالة": "Al Resalah",
    "سبيستون": "Spacetoon",
    "طيور الجنة": "Toyor Al Janah",
    "طيور بيبي": "Toyor Baby",
    "العربي 2": "Al Araby TV 2",
    "قناة دجلة الفضائية": "Dijlah TV",
    "قناة التناصح الفضائية": "Tanasuh TV",
    "تلفزيون المسار": "Al Masar TV",
    "شاهد": "Shahid",
    "دبي+": "Dubai+",
    "روتانا+": "Rotana+",
    "نتفلكس": "Netflix",
    "ستارزبلاي": "STARZPLAY",
    "CNBC عربية": "CNBC Arabia",
    "قناة SSC الرياضية": "SSC Sports",
    "MBC مصر": "MBC Masr",
    "MBC مصر (شاهد)": "MBC Masr (Shahid)",
    "MTV لبنان": "MTV Lebanon",
    "TRT عربي": "TRT Arabi",
    "euronews عربي": "euronews Arabic",
    "DW عربية": "DW Arabic",
    "العربية Business": "Al Arabiya Business",
    "هدى TV": "Huda TV",
  };
  var TV_PF_KEY = {
    'كل قنوات MBC مباشر': 'tvPfShahid',
    'كل قنوات دبي مباشر': 'tvPfAwaan',
    'قنوات أبوظبي وماجد': 'tvPfAdtv',
    'beIN باشتراكك': 'tvPfTod',
    'قنوات روتانا': 'tvPfRotana',
    'باشتراكك': 'tvPfSub'
  };

  /* v660: أربع عشرة لغة — كلّ عنصر في القسم يتبع لغة المستخدم واتجاهها.
   * النصوص من i18n/*.js · أسماء الدول من CLDR · الأسماء اللاتينية من TV_EN. */
  function tvLang(){ try{ return (typeof lang === 'string' && lang) ? lang : 'ar'; }catch(e){ return 'ar'; } }
  function tvIsAr(){ return tvLang() === 'ar'; }
  function tvDir(){ var L = tvLang(); return (L === 'ar' || L === 'ur') ? 'rtl' : 'ltr'; }
  function tvT(key, ar, en){
    var L = tvLang();
    try{
      var D = window.I18N || null;
      if(D){
        var v = D[L] && D[L][key];
        if(typeof v === 'string' && v) return v;
        if(L !== 'ar'){ var ve = D.en && D.en[key]; if(typeof ve === 'string' && ve) return ve; }
      }
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-25-tv:853'); /* guard-ok: القاموس لم يُحمّل بعد — نرجع للنصّ المضمّن */ }
    return (L === 'ar') ? ar : en;
  }
  function tt(ar, en){ return tvIsAr() ? ar : en; }
  function tvCountryName(code){
    var meta = TV_COUNTRIES[code]; if(!meta) return code;
    var L = tvLang();
    if(L === 'ar') return meta[0];
    if(code === 'intl') return tvT('tvCIntl', meta[0], meta[1]);
    try{
      var D = window.I18N && I18N[L] && I18N[L].tvCountries;
      if(D && D[code]) return D[code];
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-25-tv:865'); /* guard-ok */ }
    if(L === 'en') return meta[1];
    try{
      var iso = code.replace(/_$/, '').toUpperCase();
      if(iso.length === 2 && typeof Intl !== 'undefined' && Intl.DisplayNames){
        var dn = new Intl.DisplayNames([L], { type: 'region' }).of(iso);
        if(dn && dn !== iso) return dn;
      }
    }catch(e){ typeof __swallow === 'function' && __swallow(e, 'app-25-tv:873'); /* guard-ok: بيئة بلا CLDR — الإنجليزية بديلًا */ }
    return meta[1];
  }
  var TV_CAT_KEY = { news: 'tvCatNews', sports: 'tvCatSports', general: 'tvCatGeneral', religion: 'tvCatReligion', kids: 'tvCatKids', biz: 'tvCatBiz' };
  function tvCatName(g){
    var meta = TV_CATS[g] || TV_CATS.general;
    return tvT(TV_CAT_KEY[g] || 'tvCatGeneral', meta[0], meta[1]);
  }
  function tvChName(n){
    if(tvLang() === 'ar') return n;
    if(TV_EN[n]) return TV_EN[n];
    var s = String(n).replace(/\s*[(（][^)）]*[\u0621-\u064A][^)）]*[)）]\s*$/, '').trim();
    return s || n;
  }
  function tvPfDesc(pf){ var k = TV_PF_KEY[pf.d]; return k ? tvT(k, pf.d, pf.d) : pf.d; }
  function tvBackLbl(){ return (tvDir() === 'rtl' ? '→ ' : '← ') + tvT('tvBack', 'رجوع', 'Back'); }

  var S = { country: 'ae', cat: 'all', q: '' };
  /* v-tv-globalcat: أقسام قليلة داخل الدولة الواحدة وعابرة للدول — عند
     اختيار تصنيفها يُعرَض من كل الدول بدل «لا توجد قنوات مطابقة». */
  var TV_GLOBAL_CAT = { drama: 1, movies: 1, music: 1 };

  /* v-tv-verified: فاحص GitHub Actions اليومي يكتب tv-status.json —
   * قناة ok:false تُخفى (معرّف خاطئ/محذوف)، وok مع live تأخذ 🔴.
   * غياب الملف = لا فلترة (أول نشر). */
  var TV_STATUS = null;
  var TV_SPORTS_FRESH = [];
  var TV_MATCHES = [];
  /* v-tv-noref: تحميل واحد يشاركه فتح القسم وأوّل ضغطة تشغيل؛ بعد انتهائه يُفرَّغ فتعيد ضغطة لاحقة المحاولة إن فشل. */
  var TV_STATUS_P = null;
  var TV_STATUS_T0 = 0;
  function statusP(){
    if(!TV_STATUS_P){ TV_STATUS_T0 = Date.now(); TV_STATUS_P = loadStatus().then(function(){ TV_STATUS_P = null; }); }
    return TV_STATUS_P;
  }
  function loadStatus(){
    return fetch('/tv-status.json', { cache: 'no-store' })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){
        TV_STATUS = d ? (d.channels || {}) : null; // v-tv-no-youtube: علامة «حُمّل»؛ الفاحص لم يعد يكتب قنوات يوتيوب
        try{ window.__tvStreamsStatus = (d && d.streams) || null; }catch(e){ __swallow(e, 'tv:ss'); }
        /* v-tv-sports-fresh + v-tv-matches: قائمة الرياضة الطازجة وجدول المباريات من الفحص اليوميّ. */
        TV_SPORTS_FRESH = (d && Array.isArray(d.sports)) ? d.sports : [];
        TV_MATCHES = (d && Array.isArray(d.matches)) ? d.matches : [];
      })
      .catch(function(e){ __swallow(e, 'tv:status'); });
  }

  /* v-tv-hls (طلب المالك: بث مباشر بلا يوتيوب): tv-streams.json — روابط بث
   * HLS رسمية عامة (فهرس iptv-org) لقنواتنا + قائمة رياضية عالمية. القناة
   * التي لها رابط مباشر تُشغَّل في مشغّلنا الخاص (بلا أي علامة يوتيوب)،
   * ولا يوتيوب إطلاقًا (v-tv-no-youtube). رابط يفشل تشغيله يُستثنى لبقية الجلسة. */
  var TV_M3U = null;
  var TV_M3U_BAD = {};
  function loadStreams(){
    return fetch('/tv-streams.json', { cache: 'no-store' })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){ TV_M3U = d || null; })
      .catch(function(e){ __swallow(e, 'tv:streams'); });
  }
  /* v-tv-hls-check: هل هذا المتصفح يشغّل HLS أصيلًا (سفاري/آيفون)؟ الأصيل
   * لا يحتاج CORS، أمّا hls.js فيحتاجه — فنفلتر بنتيجة فحص GitHub اليومي. */
  var TV_NATIVE_HLS = (function(){
    try{ return !!document.createElement('video').canPlayType('application/vnd.apple.mpegurl'); }
    catch(e){ return false; }
  })();
  /* v-tv-sports-clean (المالك: «أكثر القنوات الرياضيّة ما تشتغل»): الفاحص يتبع الرابط حتّى أوّل مقطع
   * فيديو (deep.why) — مقطع/قائمة ميتة أو مشفّرة أو منتهية = لا يشتغل عند أحد فيُخفى؛ ومنع CORS في
   * خطوة لاحقة يُخفى على hls.js وحده. timeout يبقى متفائلًا (قد يكون بطء لحظيّ). */
  var TV_DEEP_DEAD = { 'variant-dead': 1, 'seg-dead': 1, 'key-dead': 1, drm: 1, 'no-segments': 1, 'no-variant': 1, ended: 1 };
  var TV_DEEP_NOCORS = { 'variant-nocors': 1, 'seg-nocors': 1, 'key-nocors': 1 };
  var TV_ARAB_CC = { sa: 1, ae: 1, qa: 1, kw: 1, bh: 1, om: 1, jo: 1, eg: 1, iq: 1, sy: 1, lb: 1, ps: 1, ye: 1, ly: 1, tn: 1, dz: 1, ma: 1, sd: 1, mr: 1 };
  function streamUsable(u, strict, cc){
    var badAt = TV_M3U_BAD[u];
    if(badAt){
      if(Date.now() - badAt < 8000) return false;
      delete TV_M3U_BAD[u];
    }
    var ss = TV_STATUS === null ? null : null;
    try{ ss = window.__tvStreamsStatus || null; }catch(e){ ss = null; }
    if(!ss || !ss[u]) return true;         // لا بيانات فحص — نتفاءل ويحسمها التشغيل
    /* v-tv-geo: 403 عند فاحص أمريكا = حجب جغرافي غالبًا — القناة تعمل في
     * منطقتها (روتانا عند مستخدمينا)؛ نتفاءل ويحسمها التشغيل الفعلي. الفاحص لا يعلّم geo ما ثبت قفله من داخل الإمارات (v-tv-region-lock). */
    /* v-tv-sports-clean: في شاشة الرياضة (strict) التفاؤل الجغرافيّ للقنوات العربيّة وحدها —
     * Rai Sport وSky F1 وNBA TV وbeIN USA مقفولة على بلدها أو مدفوعة فلا تشتغل عند مستخدمينا. */
    if(ss[u].geo) return !strict || !!TV_ARAB_CC[cc];
    if(ss[u].ok === false) return false;   // رابط ميت مؤكد
    if(!TV_NATIVE_HLS && ss[u].cors === false) return false; // المتصفح سيمنعه حتمًا
    var dw = ss[u].deep && ss[u].deep.why;
    if(dw && TV_DEEP_DEAD[dw]) return false;
    if(dw && !TV_NATIVE_HLS && TV_DEEP_NOCORS[dw]) return false;
    return true;
  }
  /* v-tv-noref (المالك ١١ ديسمبر: «ولا قناه mbc تشتغل كلهم انحذفو»): خادم MBC (شاهد) يردّ ٤٠٣ على أيّ طلب يحمل عنوان صفحة
   * غير صفحته (Referer) ويقبل الطلب نفسه بلا عنوان — والمتصفّح يرسله دائمًا، فكلّ قناة MBC فشلت ثمّ اختفت بطاقتها. الفاحص
   * يعلّم هذه الروابط `noref`؛ والمشغّل يطلبها بلا Referer: سياسة الصفحة تُبدَّل بوسم meta مدّة تشغيلها فقط ثمّ تُعاد لسياسة
   * الموقع (vercel.json). لا رمز يُستخرج ولا عنوان يُزوَّر — المتصفّح لا يذكر من أين جاء الطلب، كأيّ مشغّل خارج المتصفّح. */
  var TV_REF_SITE = 'strict-origin-when-cross-origin';
  function tvNoRef(u){
    var ss = null;
    try{ ss = window.__tvStreamsStatus || null; }catch(e){ ss = null; }
    return !!(ss && ss[u] && ss[u].noref);
  }
  function tvRefPolicy(noref){
    try{
      var m = document.getElementById('tvRefMeta');
      if(!m && !noref) return;             // لم نبدّل شيئًا — الصفحة لا تُمسّ
      if(m && m.getAttribute('content') === (noref ? 'no-referrer' : TV_REF_SITE)) return;
      if(m && m.parentNode) m.parentNode.removeChild(m); // وسم جديد لا تعديل قديم: الإدراج هو ما يطبّق السياسة
      m = document.createElement('meta');
      m.id = 'tvRefMeta';
      m.setAttribute('name', 'referrer');
      m.setAttribute('content', noref ? 'no-referrer' : TV_REF_SITE);
      document.head.appendChild(m);
    }catch(e){ __swallow(e, 'tv:ref'); }
  }
  function mOf(ch, strict){
    var raw = ch.m || (ch.h && TV_M3U && TV_M3U.byHandle && TV_M3U.byHandle[ch.h]) || null;
    if(!raw) return null;
    var list = (Array.isArray(raw) ? raw : [raw]).filter(function(u){ return streamUsable(u, strict, ch.c); });
    return list.length ? list : null;
  }

  function clearChannelFailures(ch){
        var raw = ch.m || (ch.h && TV_M3U && TV_M3U.byHandle && TV_M3U.byHandle[ch.h]) || null;
        (Array.isArray(raw) ? raw : raw ? [raw] : []).forEach(function(u){ delete TV_M3U_BAD[u]; });
      }

      /* v659: رقم البثّ من الفحص اليومي — احتياط حين يصمت السيرفر. يُستعمل فقط
   * إن كان الفحص طازجًا (٣٦ ساعة) والتضمين مسموحًا، وإلّا نرجع للسلوك القديم. */
  /* v661: القسم لا يعرض إلّا ما يشتغل فعلًا.
   * الفحص طازج (≤٣ ساعات) → تظهر القناة التي تبثّ الآن أو بثّت خلال ٧ أيام.
   * الفحص بائت أو غائب → لا فلترة (لا نُفرغ القسم بسبب عطل في الفاحص). */
  /* v-tv-hls: الفاحص يمر مرة باليوم — نافذة «طازج» ٣ ساعات كانت تجعل الفلتر
   * يعمل ٣ ساعات فقط وبقية اليوم تظهر القنوات الميتة كلها. ٢٦ ساعة تغطي
   * الدورة كاملة، و«بثت مؤخرًا» ٣٠ يومًا كي لا تختفي قناة تبث أحيانًا. */
  /* v-direct-tv: أبقِ أسماء الدليل الحالية، لكن التشغيل لا يمر إلا عبر HLS/DASH. */
  /* v-tv-inapp-only (طلب المالك: «القنوات تحوّلني على جوجل وقنوات اليوتيوب
     مااريدها»): لا تُعرض إلّا قناة لها بثّ مباشر يشتغل داخل التطبيق. القنوات
     التي تعتمد على يوتيوب أو تحويل خارجيّ (بلا m3u8) تُخفى — لا تحويل ولا يوتيوب.
     يخفي هذا أيضًا زرَّ دولةٍ كلّ قنواتها بلا بثّ. */
  /* v-tv-nofail: لا نُفرِّغ الشاشة أبدًا — قبل تحميل روابط البثّ (أو لو فشل
     تحميلها) نعرض كل القنوات؛ وبعد التحميل فقط نُخفي ما لا بثّ له. */
  /* v-tv-dubaiplus-frame (المالك ١٢ ديسمبر: «حط القنوات داخل التطبيق وليس خارجي»): قنوات دبي مقفولة برمز (٤٠٣ من داخل الإمارات)
   * فلا تدخل مشغّلنا؛ لكنّ منصّتها الرسميّة دبي+ تقبل العرض داخل إطار (لا X-Frame-Options ولا frame-ancestors — فحص المالك
   * وChrome حقيقيّ). فالبطاقة تفتح مشغّل دبي+ نفسه داخل القسم (`f`)، بحساب المستخدم وإعلاناتهم — لا رمز يُستخرج. أبوظبي
   * (ستارزبلاي) ترسل X-Frame-Options: DENY فتبقى خارجيّة. الإطار مقصور على دبي+ (TV_FRAME_OK). */
  var TV_FRAME_OK = /^https:\/\/www\.dubaiplus\.net\//;
  function tvFrameOf(ch){ return ch && typeof ch.f === 'string' && TV_FRAME_OK.test(ch.f) ? ch.f : null; }
  function chVisible(ch){ return !TV_M3U || !!mOf(ch) || !!tvFrameOf(ch); }

  /* حل معرّف القناة الرقمي (UC...) — من ملف الفحص اليومي أولًا، ثم السيرفر */

  function shell(){
    var el = document.getElementById('omranTvShell');
    if(el) return el;
    el = document.createElement('div');
    el.id = 'omranTvShell';
    el.dir = tvDir();
    el.style.cssText = 'position:fixed;inset:0;z-index:9500;background:var(--bg,#0a0b10);display:none;flex-direction:column;overflow:hidden;';
    el.innerHTML =
      '<div style="display:flex;align-items:center;gap:10px;padding:12px 14px calc(6px);border-bottom:1px solid var(--border,rgba(255,255,255,.08));">' +
        '<h2 id="tvTitleTxt" style="margin:0;font-size:17px;flex:1;">' + tvT('tvTitle', '📺 تلفزيون', '📺 TV') + '</h2>' +
        '<button type="button" id="tvClose" aria-label="close" style="background:none;border:1px solid var(--border,rgba(255,255,255,.15));border-radius:50%;width:34px;height:34px;color:inherit;font-size:15px;cursor:pointer;">✕</button>' +
      '</div>' +
      '<div id="tvPlayerWrap" style="display:none;flex-direction:column;flex:1;min-height:0;">' +
        '<div style="display:flex;align-items:center;gap:8px;padding:8px 14px;">' +
          '<button type="button" id="tvBack" style="background:none;border:1px solid var(--border,rgba(255,255,255,.15));border-radius:10px;padding:6px 14px;color:inherit;cursor:pointer;">' + tvBackLbl() + '</button>' +
          '<span id="tvNowName" style="font-size:14px;font-weight:700;"></span>' +
          /* v-tv-dubaiplus-frame: مخرج احتياطيّ للمنصّة الرسميّة حين لا يحفظ الإطار تسجيل الدخول (سفاري/غلاف هواوي يحجبان كوكيز الطرف الثالث) */
          '<button type="button" id="tvSiteBtn" style="display:none;margin-inline-start:auto;background:none;border:1px solid var(--border,rgba(255,255,255,.15));border-radius:10px;padding:6px 12px;color:inherit;cursor:pointer;font-size:12px;white-space:nowrap;"></button>' +
        '</div>' +
        '<div style="flex:1;min-height:0;background:#000;position:relative;">' +
          /* v-tv-hls: مشغّلنا الخاص — بث مباشر نظيف بلا أي علامة يوتيوب */
          '<video id="tvVideo" controls playsinline style="display:none;position:absolute;inset:0;width:100%;height:100%;background:#000;"></video>' +
        '</div>' +
      '</div>' +
      '<div id="tvBrowse" style="display:flex;flex-direction:column;flex:1;min-height:0;">' +
        '<div style="padding:8px 14px 0;"><input id="tvSearch" type="search" placeholder="🔍 ' + tvT('tvSearchPh', 'ابحث عن قناة...', 'Search channels...') + '" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid var(--border,rgba(255,255,255,.12));background:rgba(255,255,255,.04);color:inherit;font-size:14px;"></div>' +
        '<div id="tvCountries" style="display:flex;gap:6px;overflow-x:auto;padding:10px 14px 4px;-webkit-overflow-scrolling:touch;"></div>' +
        '<div id="tvCats" style="display:flex;gap:6px;overflow-x:auto;padding:6px 14px;-webkit-overflow-scrolling:touch;"></div>' +
        '<div id="tvMeta" style="padding:0 14px 2px;font-size:11px;color:var(--muted,#98a0b3);min-height:14px;"></div>' +
        '<div id="tvGrid" style="flex:1;min-height:0;overflow-y:auto;padding:8px 14px calc(20px + env(safe-area-inset-bottom,0px));display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;align-content:start;"></div>' +
      '</div>';
    document.body.appendChild(el);
    el.querySelector('#tvClose').onclick = closeTv;
    el.querySelector('#tvBack').onclick = stopByUser;
    el.querySelector('#tvSiteBtn').onclick = function(){ if(S.frameSrc) openExternal(S.frameSrc); };
    el.querySelector('#tvSearch').oninput = function(){ S.q = this.value.trim(); renderGrid(); };
    return el;
  }

  function chipCss(active){
    return 'flex:0 0 auto;border-radius:999px;padding:7px 13px;font-size:13px;cursor:pointer;white-space:nowrap;' +
      (active
        ? 'background:var(--omGold,#d4af37);color:#141414;border:1px solid var(--omGold,#d4af37);font-weight:700;'
        : 'background:rgba(255,255,255,.05);color:inherit;border:1px solid var(--border,rgba(255,255,255,.12));');
  }

  function renderChips(){
    var el = shell();
    var cw = el.querySelector('#tvCountries');
    cw.innerHTML = '';
    /* v-tv-hls (طلب المالك: «رتب لي الرياضة»): زرّ أول ثابت — كل القنوات
     * الرياضية الشغالة من كل الدول في شاشة واحدة، العربية أولًا. */
    var sb = document.createElement('button');
    sb.type = 'button';
    sb.style.cssText = chipCss(S.country === '__sports');
    sb.textContent = '🏆 ' + tvT('tvSportsWorld', 'رياضة العالم', 'World Sports');
    sb.onclick = function(){ S.country = '__sports'; S.cat = 'all'; renderChips(); renderGrid(); };
    cw.appendChild(sb);
    /* v-tv-drama (طلب المالك: «دراما ولايف شو»): زرّ يجمع الدراما والأفلام
     * والمنوّعات الشغّالة داخل التطبيق من كل الدول في شاشة واحدة. */
    var drb = document.createElement('button');
    drb.type = 'button';
    drb.style.cssText = chipCss(S.country === '__drama');
    drb.textContent = '🎭 ' + tvT('tvDramaWorld', 'دراما ومنوّعات', 'Drama & Shows');
    drb.onclick = function(){ S.country = '__drama'; S.cat = 'all'; renderChips(); renderGrid(); };
    cw.appendChild(drb);
    /* v-tv-matches (المالك: «جدول مباريات مثل ياسين تيفي»): مباريات الأسبوعين القادمين بتوقيت الجهاز (أندية ومنتخبات). */
    var mb = document.createElement('button');
    mb.type = 'button';
    mb.style.cssText = chipCss(S.country === '__matches');
    mb.textContent = '📅 ' + tvT('tvMatches', 'جدول المباريات', 'Match schedule');
    mb.onclick = function(){ S.country = '__matches'; S.cat = 'all'; renderChips(); renderGrid(); };
    cw.appendChild(mb);
    /* v-tv-fta (المالك: «قنوات mbc… شي خاص لي»): كلّ قنوات MBC الشغّالة من كلّ الدول بنقرة — اسم علامة لا يُترجَم. */
    if(TV_CH.some(function(ch){ return tvIsMbc(ch) && chVisible(ch); })){
      var mcb = document.createElement('button');
      mcb.type = 'button';
      mcb.style.cssText = chipCss(S.country === '__mbc');
      mcb.textContent = '📺 MBC';
      mcb.onclick = function(){ S.country = '__mbc'; S.cat = 'all'; renderChips(); renderGrid(); };
      cw.appendChild(mcb);
    }
    Object.keys(TV_COUNTRIES).forEach(function(code){
      /* v-tv-hls: دولة بلا أي قناة ظاهرة (كلها ميتة) لا يظهر زرها — كانت
       * تفتح شبكة فاضية (مصر ٠ من ١٣ في فحص اليوم). */
      if(!TV_CH.some(function(ch){ return ch.c === code && chVisible(ch); })) return;
      var meta = TV_COUNTRIES[code];
      var b = document.createElement('button');
      b.type = 'button';
      b.style.cssText = chipCss(S.country === code);
      b.textContent = meta[2] + ' ' + tvCountryName(code);
      b.onclick = function(){ S.country = code; renderChips(); renderGrid(); };
      cw.appendChild(b);
    });
    var gw = el.querySelector('#tvCats');
    gw.innerHTML = '';
    var allB = document.createElement('button');
    allB.type = 'button';
    allB.style.cssText = chipCss(S.cat === 'all');
    allB.textContent = tvT('tvAll', 'الكل', 'All');
    allB.onclick = function(){ S.cat = 'all'; renderChips(); renderGrid(); };
    gw.appendChild(allB);
    Object.keys(TV_CATS).forEach(function(g){
      var meta = TV_CATS[g];
      var b = document.createElement('button');
      b.type = 'button';
      b.style.cssText = chipCss(S.cat === g);
      b.textContent = meta[2] + ' ' + tvCatName(g);
      b.onclick = function(){ S.cat = g; renderChips(); renderGrid(); };
      gw.appendChild(b);
    });
  }

  /* فتح رابط خارجي: داخل غلاف أندرويد نغيّر الموقع — معالج الروابط في
   * الغلاف يحوّل المضيف الغريب لتطبيق/متصفح النظام ولا يبحر بصفحتنا؛
   * في المتصفح العادي نافذة جديدة. */
  function openExternal(url){
    var inApp = false;
    try{ inApp = typeof window.omranLikelyApp === 'function' && window.omranLikelyApp(); }
    catch(e){ __swallow(e, 'tv:inapp'); }
    if(inApp){ try{ location.href = url; return; }catch(e){ __swallow(e, 'tv:extapp'); } }
    try{ window.open(url, '_blank', 'noopener'); }catch(e){ __swallow(e, 'tv:extwin'); }
  }

  function renderPlatforms(grid){
    var head = document.createElement('div');
    head.style.cssText = 'grid-column:1/-1;font-size:13px;color:var(--muted,#98a0b3);padding:2px 2px 0;';
    head.textContent = tvT('tvPlatforms', 'منصات رسمية — تفتح بحسابك', 'Official platforms — open with your account');
    grid.appendChild(head);
    var row = document.createElement('div');
    row.style.cssText = 'grid-column:1/-1;display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;-webkit-overflow-scrolling:touch;';
    TV_PLATFORMS.forEach(function(pf){
      var b = document.createElement('button');
      b.type = 'button';
      b.style.cssText = 'flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 14px;border-radius:14px;border:1px solid var(--omGoldSoft,rgba(212,175,55,.35));background:rgba(212,175,55,.06);color:inherit;cursor:pointer;min-width:96px;';
      var pfIn = !!tvFrameOf(pf);          /* v-tv-dubaiplus-frame: دبي+ داخل القسم (صفحة البثّ المباشر)، والباقي خارجيّ */
      b.innerHTML = '<span style="font-size:22px;">' + pf.i + '</span><span style="font-size:13px;font-weight:700;">' + tvChName(pf.n) + (pfIn ? '' : ' ↗') + '</span><span style="font-size:10.5px;color:var(--muted,#98a0b3);">' + tvPfDesc(pf) + '</span>';
      b.onclick = function(){ if(pfIn){ tvPlayTok++; stopFrame(); playFrame(pf); } else openExternal(pf.u); };
      row.appendChild(b);
    });
    grid.appendChild(row);
    var sep = document.createElement('div');
    sep.style.cssText = 'grid-column:1/-1;font-size:13px;color:var(--muted,#98a0b3);padding:6px 2px 0;';
    sep.textContent = tvT('tvLiveIn', 'قنوات مباشرة داخل التطبيق', 'Live channels inside the app');
    grid.appendChild(sep);
  }

  /* v-tv-matches: لقطة يوميّة من الفاحص (tv-status.json ← matches)، لا نتائج حيّة. الناقل يُذكر حيث حقوق
   * المنطقة معروفة ومستقرّة فقط، ولا زرّ تشغيل لقناة مدفوعة — لا بديل «ياسين/الأسطورة». الأسماء خارجيّة
   * فتُبنى بـtextContent لا innerHTML. */
  var TV_MATCH_PAID = { 'eng.1': 'beIN SPORTS', 'uefa.champions': 'beIN SPORTS', 'uefa.europa': 'beIN SPORTS' };
  function renderMatches(grid, el){
    var now = Date.now();
    var rows = TV_MATCHES.filter(function(m){ var t = Date.parse(m && m.t); return t > now - 2 * 36e5 && t < now + 14 * 864e5; });
    var meta = el.querySelector('#tvMeta');
    if(meta) meta.textContent = tvT('tvMatchesNote', 'الأوقات بتوقيت جهازك · الجدول يتحدّث يوميًّا', 'Times in your device clock · schedule updates daily');
    if(!rows.length){
      var empty = document.createElement('div');
      empty.style.cssText = 'grid-column:1/-1;color:var(--muted,#98a0b3);padding:24px 0;text-align:center;';
      empty.textContent = tvT('tvNoMatches', 'لا مباريات في الجدول الآن', 'No scheduled matches right now');
      grid.appendChild(empty);
      return;
    }
    var L = tvLang();
    var today = new Date(now).toDateString();
    rows.forEach(function(m){
      var t = Date.parse(m.t), d = new Date(t);
      var opts = d.toDateString() === today ? { hour: '2-digit', minute: '2-digit' } : { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' };
      var when;
      try{ when = d.toLocaleString(L, opts); }catch(e){ when = d.toLocaleString(undefined, opts); }
      var live = now >= t && now < t + 2 * 36e5;
      var row = document.createElement('div');
      row.className = 'tvMatchRow';
      row.style.cssText = 'grid-column:1/-1;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;border:1px solid var(--border,rgba(255,255,255,.1));background:rgba(255,255,255,.03);';
      var tm = document.createElement('div');
      tm.style.cssText = 'flex:0 0 auto;min-width:64px;text-align:center;font-size:13px;font-weight:700;line-height:1.5;';
      tm.textContent = when;
      if(live){
        var lv = document.createElement('div');
        lv.style.cssText = 'font-size:10px;color:#ff5a5a;font-weight:800;';
        lv.textContent = '🔴 ' + tvT('tvMatchLive', 'جارية الآن', 'Live now');
        tm.appendChild(lv);
      }
      var mid = document.createElement('div');
      mid.style.cssText = 'flex:1;min-width:0;';
      var teams = document.createElement('div');
      teams.dir = 'auto';
      teams.style.cssText = 'font-size:14px;font-weight:600;line-height:1.5;';
      teams.textContent = m.h + '  ×  ' + m.a;
      var sub = document.createElement('div');
      sub.dir = 'auto';
      sub.style.cssText = 'font-size:11px;color:var(--muted,#98a0b3);margin-top:2px;';
      sub.textContent = '⚽ ' + (m.ln || m.lg || '') + (TV_MATCH_PAID[m.lg] ? '  ·  📺 ' + TV_MATCH_PAID[m.lg] + ' (' + tvT('tvMatchPaid', 'مدفوعة', 'Paid') + ')' : '');
      mid.appendChild(teams);
      mid.appendChild(sub);
      row.appendChild(tm);
      row.appendChild(mid);
      grid.appendChild(row);
    });
  }

  var TV_CAT_RANK = { sports: 0, general: 1, drama: 2, movies: 3, music: 4, news: 5, biz: 6, kids: 7, religion: 8 };
  function tvCatRank(ch){ var r = TV_CAT_RANK[ch.g]; return r === undefined ? 9 : r; }
  function tvIsMbc(ch){ return /^MBC/.test(ch.n); }

  function renderGrid(){
    var el = shell();
    var grid = el.querySelector('#tvGrid');
    grid.innerHTML = '';
    var q = S.q.toLowerCase();
    if(!q && S.cat === 'all' && S.country !== '__sports' && S.country !== '__drama' && S.country !== '__matches' && S.country !== '__mbc') renderPlatforms(grid);
    if(!q && S.country === '__matches'){ renderMatches(grid, el); return; }
    var list;
    if(!q && S.country === '__sports'){
      /* v-tv-hls: شاشة «رياضة العالم» — قنواتنا الرياضية + كل قناة رياضية
       * لها بث مباشر في الفهرس، بلا تكرار، العربية أولًا. */
      var ARAB_CC = ['sa','ae','qa','kw','bh','om','jo','eg','iq','sy','lb','ps','ye','ly','tn','dz','ma','sd','mr'];
      var seenN = {}, seenU = {};
      list = [];
      TV_CH.forEach(function(ch){
        var u0 = ch.g === 'sports' ? mOf(ch, true) : null;
        if(!u0){
          /* v-tv-dubaiplus-frame: رياضة دبي وسباقاتها تُشغَّل في إطار المنصّة — مكانها هنا أيضًا، واسمها محجوز من تكرار الفهرس */
          if(ch.g === 'sports' && tvFrameOf(ch)){ seenN[ch.n.toLowerCase().replace(/\s+/g, '')] = 1; list.push(ch); }
          return;
        }
        seenN[ch.n.toLowerCase().replace(/\s+/g, '')] = 1;
        u0.forEach(function(u){ seenU[u] = 1; }); // نفس البث باسمين = قناة واحدة
        list.push(Object.assign({}, ch, { m: u0 }));
      });
      /* v-tv-sports-fresh: الطازجة من الفحص اليوميّ أوّلًا، ثمّ نسخة tv-streams.json الثابتة احتياطًا. */
      TV_SPORTS_FRESH.concat((TV_M3U && TV_M3U.sports) || []).forEach(function(s){
        if(!s || !s.n || !s.m) return;
        var k = s.n.toLowerCase().replace(/\s+/g, '');
        var us = (Array.isArray(s.m) ? s.m : [s.m]).filter(function(u){ return streamUsable(u, true, s.c); });
        if(seenN[k] || !us.length || us.some(function(u){ return seenU[u]; })) return;
        seenN[k] = 1; us.forEach(function(u){ seenU[u] = 1; });
        list.push({ n: s.n, c: s.c, g: 'sports', m: us });
      });
      list.sort(function(a, b){
        var ia = ARAB_CC.indexOf(a.c), ib = ARAB_CC.indexOf(b.c);
        if(ia < 0) ia = 99; if(ib < 0) ib = 99;
        if(ia !== ib) return ia - ib;
        return a.n < b.n ? -1 : 1;
      });
    } else if(!q && S.country === '__drama'){
      /* v-tv-drama: كل قنوات الدراما والأفلام والمنوّعات الشغّالة داخل التطبيق
       * من كل الدول في شاشة واحدة — الدراما أولًا ثم الأفلام ثم المنوّعات. */
      var ORDER = { drama: 0, movies: 1, music: 2 };
      list = TV_CH.filter(function(ch){ return ORDER[ch.g] !== undefined && (!TV_M3U || mOf(ch)); });
      list.sort(function(a, b){
        if(ORDER[a.g] !== ORDER[b.g]) return ORDER[a.g] - ORDER[b.g];
        return a.n < b.n ? -1 : 1;
      });
    } else if(!q && S.country === '__mbc'){
      /* v-tv-fta: الاسم المكرّر (MBC مصر بمعرّفين) يظهر مرّة واحدة. */
      var seenM = {};
      list = TV_CH.filter(function(ch){
        if(!tvIsMbc(ch) || !chVisible(ch) || seenM[ch.n]) return false;
        if(S.cat !== 'all' && ch.g !== S.cat) return false;
        seenM[ch.n] = 1;
        return true;
      });
    } else {
      list = TV_CH.filter(function(ch){
        if(!chVisible(ch)) return false;
        if(q) return (ch.n + ' ' + (ch.h || '')).toLowerCase().indexOf(q) !== -1; // البحث يتجاوز فلتر البلد
        if(S.cat !== 'all' && TV_GLOBAL_CAT[S.cat]) return ch.g === S.cat; // دراما/أفلام/طرب من كل الدول
        if(ch.c !== S.country) return false;
        if(S.cat !== 'all' && ch.g !== S.cat) return false;
        return true;
      });
      // الحيّ الآن أولًا — وصاحب البث المباشر النظيف قبله
      /* v-tv-uae (المالك: «قنوات الإمارات الرياضية والعادية رتبها»): تبويب الإمارات بالتصنيف — الرياضة ثمّ
       * العامّة ثمّ الأخبار والاقتصاد ثمّ الأطفال. بقيّة الدول على ترتيبها القديم. */
      var byCat = !q && S.country === 'ae' && S.cat === 'all';
      list.sort(function(a, b){
        var la = (mOf(a) || tvFrameOf(a)) ? 2 : 0;   /* v-tv-dubaiplus-frame: قنوات دبي+ مباشرة داخل القسم أيضًا */
        var lb = (mOf(b) || tvFrameOf(b)) ? 2 : 0;
        if(lb !== la) return lb - la;
        return byCat ? tvCatRank(a) - tvCatRank(b) : 0;
      });
    }
    var liveNow = list.filter(function(x){ return !!mOf(x) || !!tvFrameOf(x); }).length;
    var meta = el.querySelector('#tvMeta');
    /* v-tv-diag: سطر تشخيص ظاهر يكسر حلقة «ما تغيّر شي» — يقول للمالك النسخة،
       ونوع تشغيل HLS على جهازه، وهل حُمّلت روابط البثّ فعلًا. */
    var __links = (TV_M3U && TV_M3U.byHandle) ? Object.keys(TV_M3U.byHandle).length : 0;
    /* v-i18n-14: السطر كان «HLS أصلي · روابط:» بالعربيّة في كلّ اللغات — كلمتاه بلغة الواجهة */
    var __hls = TV_NATIVE_HLS ? tvT('tvDiagNativeHls', 'HLS أصلي', 'native HLS') : 'hls.js';
    if(meta) meta.textContent = '⚙︎ TV-12 · ' + __hls + ' · ' + tvT('tvDiagLinks', 'روابط', 'links') + ':' + __links
      + (liveNow ? ' · ' + liveNow + ' ' + tvT('tvLiveCount', 'قناة مباشرة', 'live') : '');
    if(!list.length){
      var empty = document.createElement('div');
      empty.style.cssText = 'grid-column:1/-1;color:var(--muted,#98a0b3);padding:24px 0;text-align:center;';
      empty.textContent = tvT('tvNoMatch', 'لا توجد قنوات مطابقة', 'No matching channels');
      grid.appendChild(empty);
      return;
    }
    list.forEach(function(ch){
      var card = document.createElement('button');
      card.type = 'button';
      card.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px 8px;border-radius:14px;border:1px solid var(--border,rgba(255,255,255,.1));background:rgba(255,255,255,.03);color:inherit;cursor:pointer;text-align:center;';
      var cat = TV_CATS[ch.g] || TV_CATS.general;
      var direct = mOf(ch);
        var badge = (direct || tvFrameOf(ch))
          ? '<span style="font-size:10px;color:#3ddc84;font-weight:800;">▶ ' + tvT('tvDirect', 'بث مباشر داخل التطبيق', 'Live in app') + '</span>'
          : ch.u
          ? '<span style="font-size:10px;color:var(--muted,#98a0b3);">↗ ' + tvT('tvOfficial', 'المنصة الرسمية', 'Official site') + '</span>'
          : '<span style="font-size:10px;color:#a5a5ad;font-weight:700;">' + tvT('tvUnavailable', 'لا يوجد بث مباشر داخل التطبيق', 'No in-app live stream') + '</span>';
          card.innerHTML = '<span style="font-size:26px;">' + cat[2] + '</span><span style="font-size:13px;font-weight:600;line-height:1.5;">' + tvChName(ch.n) + '</span>' + badge;
      card.onclick = function(){ playChannel(ch, card); };
      grid.appendChild(card);
    });
  }

  /* v-tv-live: الفحص اللحظي عند الضغطة — تضمين live_stream القديم لا يعمل
   * لأغلب القنوات وبعضها يمنع التضمين. السيرفر يرجع رقم فيديو البث الجاري:
   * مسموح تضمينه → داخل التطبيق؛ ممنوع → تطبيق يوتيوب على البث نفسه. */

  /* v659: تشغيل داخل التطبيق — نقطة واحدة يستعملها المسار العادي والاحتياطي */

  /* v-tv-hls: تحميل مكتبة hls.js محليًا عند أول حاجة (سفاري يشغّل m3u8 أصلًا) */
  var hlsLibP = null;
  function loadHlsLib(){
    if(window.Hls) return Promise.resolve();
    if(hlsLibP) return hlsLibP;
    hlsLibP = new Promise(function(res, rej){
      var sc = document.createElement('script');
      sc.src = '/js/vendor/hls.min.js';
      sc.onload = res;
      sc.onerror = function(){ hlsLibP = null; rej(new Error('hls lib')); };
      document.head.appendChild(sc);
    });
    return hlsLibP;
  }
  var curHls = null;
  /* v-tv-reliable: لا شاشة سوداء — لكل مصدر مهلة، ثم نجرب البديل. */
    function playHls(ch, url, card, onFail){
      var el = shell();
      var v = el.querySelector('#tvVideo');
      var failed = false;
      /* v-tv-dubaiplus-frame (مراجعة): مهلة الـ١٨ ث ومسار hls.js غير المتزامن يبقيان بعد الرجوع أو اختيار قناة أخرى — كانا يُشغّلان
       * صوت القناة القديمة تحت إطار دبي+ أو يغلقانه عبر stopPlayer. ضغطة أحدث (tvPlayTok) تجعل هذه المحاولة بائتة لا تلمس شيئًا. */
      var tok = tvPlayTok;
      var timer = setTimeout(fail, 18000); // مهلة أطول للبثّ البطيء قبل الاستسلام
      tvRefPolicy(tvNoRef(url));           /* v-tv-noref: قبل أوّل طلب للرابط — الأصيل وhls.js كلاهما يتبع سياسة الصفحة */
      function ready(){ if(timer){ clearTimeout(timer); timer = null; } }
      function fail(){
        if(failed) return;
        failed = true;
        ready();
        if(tok !== tvPlayTok) return;      /* بائتة: المستخدم ترك القناة — لا وسم ولا إيقاف ولا رابط تالٍ */
        TV_M3U_BAD[url] = Date.now();
        stopHls();
        if(typeof onFail === 'function') onFail();
      }
      function show(){
        S.nowName = ch.n;
        el.querySelector('#tvNowName').textContent = tvChName(ch.n);
        v.style.display = 'block';
        el.querySelector('#tvBrowse').style.display = 'none';
        el.querySelector('#tvPlayerWrap').style.display = 'flex';
      }
      function startPlayback(){
        v.autoplay = true;
        v.muted = false;
        try{ v.removeAttribute('muted'); }catch(e){ __swallow(e, 'tv:unmute-attr'); }
        v.play().catch(function(e){
          if(!e || e.name !== 'NotAllowedError'){ fail(); return; }
          /* Chrome/WebView يفقد إذن التشغيل بعد تحميل HLS غير المتزامن.
           * أعد التشغيل صامتًا بدل إبقاء الشاشة عند 0:00؛ التحكم الظاهر
           * يتيح للمستخدم تشغيل الصوت بلمسة واحدة. */
          v.muted = true;
          try{ v.setAttribute('muted', ''); }catch(x){ __swallow(x, 'tv:mute-attr'); }
          v.play().catch(fail);
        });
      }
      /* v-tv-native-resilient (شكوى المالك «كل القنوات تقطّع» على المشغّل
         المدمج): خطأ لحظيّ على البثّ الحيّ كان يُوقف القناة فورًا. الآن نعيد
         التحميل بهدوء عدّة مرّات قبل الاستسلام، ونصفّر العدّاد عند التشغيل. */
      var __vRetry = 0;
      v.onerror = function(){
        if(__vRetry < 4){
          __vRetry++;
          try{ v.load(); v.src = url; v.play().catch(function(e){ __swallow(e, 'tv:native-replay'); }); return; }
          catch(e){ __swallow(e, 'tv:native-retry'); }
        }
        fail();
      };
      v.onplaying = function(){ __vRetry = 0; ready(); };
      v.onstalled = function(){ /* المشغّل يعيد التعبئة تلقائيًّا — لا نوقفها */ };
      v.onloadedmetadata = null;
      if(v.canPlayType('application/vnd.apple.mpegurl')){
        show();
        v.preload = 'auto';
        v.src = url;
        startPlayback();
        return;
      }
      loadHlsLib().then(function(){
        if(tok !== tvPlayTok){ fail(); return; }   /* المكتبة وصلت بعد ترك القناة */
        if(!window.Hls || !window.Hls.isSupported()){ fail(); return; }
        show();
        /* v-tv-smooth (شكوى المالك «الشاشة تقطع»): البثّ يعمل لكنّه يتلقّم.
           تخزين أمامي أكبر، بقاء خلف الحافة الحيّة للاستقرار، معالجة خارج
           الخيط الرئيسي (أقل تجمّد على أجهزة أندرويد الضعيفة)، ومحاولات أكثر. */
        curHls = new window.Hls({
          enableWorker: true,
          lowLatencyMode: false,
          maxBufferLength: 30,
          maxMaxBufferLength: 60,
          backBufferLength: 30,
          liveSyncDurationCount: 4,
          liveMaxLatencyDurationCount: 15,
          manifestLoadingTimeOut: 12000, manifestLoadingMaxRetry: 4,
          levelLoadingTimeOut: 12000, levelLoadingMaxRetry: 4,
          fragLoadingTimeOut: 20000, fragLoadingMaxRetry: 6
        });
        var __recover = 0;
        curHls.on(window.Hls.Events.ERROR, function(ev, data){
          try{ if(data) console.warn('[tv:hls]', data.type, data.details, !!data.fatal, url); }catch(e){ __swallow(e, 'tv:hls-log'); }
          if(!data || !data.fatal) return;
          /* لا نستسلم عند أوّل خطأ قاتل — نحاول الاستعادة قبل الانتقال للبديل:
             شبكة → أعد التحميل، وسائط → أصلح المخزن؛ حتى ٤ مرّات. */
          try{
            if(data.type === window.Hls.ErrorTypes.NETWORK_ERROR && __recover < 4){ __recover++; curHls.startLoad(); return; }
            if(data.type === window.Hls.ErrorTypes.MEDIA_ERROR && __recover < 4){ __recover++; curHls.recoverMediaError(); return; }
          }catch(e){ __swallow(e, 'tv:hls-recover'); }
          fail();
        });
        /* اربط MediaSource بالفيديو أولًا؛ تحميل المصدر قبله كان يجلب القطع
         * لكن يترك video.src فارغًا في Chrome/WebView. */
        curHls.on(window.Hls.Events.MEDIA_ATTACHED, function(){ if(!failed && curHls) curHls.loadSource(url); });
        curHls.on(window.Hls.Events.MANIFEST_PARSED, startPlayback);
        curHls.attachMedia(v);
      }).catch(fail);
    }
      function stopHls(){
    var el = document.getElementById('omranTvShell');
    try{ if(curHls){ curHls.destroy(); curHls = null; } }catch(e){ __swallow(e, 'tv:hls-stop'); }
    if(el){
      var v = el.querySelector('#tvVideo');
      if(v){ try{ v.pause(); }catch(e){ __swallow(e, 'tv:vid-pause'); } v.removeAttribute('src'); try{ v.load(); }catch(e){ __swallow(e, 'tv:vid-load'); } v.style.display = 'none'; }
    }
    tvRefPolicy(false);                    /* v-tv-noref: بعد إيقاف المشغّل — خارج التشغيل سياسة الموقع كما هي */
  }

  /* v-tv-hls-check: رسالة على البطاقة بدل قذف المستخدم خارج التطبيق */
  function cardOff(card){
    if(!card) return;
    var old = card.innerHTML;
    card.innerHTML = '<span style="font-size:26px;">😴</span><span style="font-size:12px;">' + tvT('tvOff', 'القناة موقفة البث حاليًا', 'Not streaming right now') + '</span>';
    setTimeout(function(){ card.innerHTML = old; }, 2600);
  }

  /* v-direct-tv: تشغيل مباشر فقط — لا يوتيوب ولا تحويل خارجي. */
  /* v-tv-noref: علامة noref في tv-status.json (١٩٠ ك.ب) وروابط البثّ في tv-streams.json (٤٥ ك.ب) — البطاقة تصير قابلة للضغط قبل
   * وصول العلامات، فيخرج طلب MBC بـReferer ويُرفض. أوّل تشغيل ينتظر الحالة، وآخر ضغطة هي التي تُشغَّل. المهلة ٣ ثوانٍ من بدء
   * **تحميل الحالة** لا من كلّ ضغطة: تحميل معلّق على شبكة ضعيفة لا يؤخّر كلّ ضغطة ٣ ثوانٍ ولا تعيد الضغطات المتتابعة العدّ. */
  var tvPlayTok = 0;
  function playChannel(ch, card){
    var tok = ++tvPlayTok;
    if(TV_STATUS !== null){ playChannelNow(ch, card); return; }
    var sp = statusP();
    var left = Math.max(0, 3000 - (Date.now() - TV_STATUS_T0));
    Promise.race([sp, new Promise(function(res){ setTimeout(res, left); })])
      .then(function(){ if(tok === tvPlayTok) playChannelNow(ch, card); });
  }
  function playChannelNow(ch, card){
    clearChannelFailures(ch);
    stopFrame();
    var mu = mOf(ch);
    if((!mu || !mu.length) && tvFrameOf(ch)){ playFrame(ch); return; }   /* v-tv-dubaiplus-frame */
    if(!mu || !mu.length){ stopPlayer(); cardOff(card); return; }
    var i = 0;
    var tryNext = function(){
      if(i >= mu.length){ stopPlayer(); cardOff(card); setTimeout(renderGrid, 0); return; }
      playHls(ch, mu[i++], card, tryNext);
    };
    tryNext();
  }


  /* v-tv-noref: الرجوع والإغلاق (بيد المستخدم) يلغيان ضغطة تنتظر الحالة. ليس داخل stopPlayer: مسارات فشل قناة أقدم تمرّ منه،
   * فكانت تلغي ضغطة أحدث ما زالت تنتظر. */
  function stopByUser(){ tvPlayTok++; stopPlayer(); }
  /* v-tv-dubaiplus-frame: مشغّل المنصّة في إطار مكان الفيديو. sandbox بلا allow-top-navigation: الإطار لا يقدر يبحر بصفحتنا؛
   * allow-same-origin وallow-scripts وallow-forms لتسجيل الدخول وreCAPTCHA، وallow-popups للدخول بحساب خارجيّ. */
  function playFrame(ch){
    var src = tvFrameOf(ch);
    if(!src) return;
    var el = shell();
    stopHls();
    var box = el.querySelector('#tvVideo').parentNode;
    var f = document.createElement('iframe');
    f.id = 'tvFrame';
    f.setAttribute('allow', 'autoplay; encrypted-media; fullscreen; picture-in-picture');
    f.setAttribute('allowfullscreen', '');
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation');
    f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#000;';
    f.src = src;
    box.appendChild(f);
    S.nowName = ch.n;
    S.frameSrc = src;
    el.querySelector('#tvNowName').textContent = tvChName(ch.n);
    var ext = el.querySelector('#tvSiteBtn');
    ext.textContent = '↗ ' + tvT('tvOfficial', 'المنصة الرسمية', 'Official site');
    ext.style.display = '';
    el.querySelector('#tvBrowse').style.display = 'none';
    el.querySelector('#tvPlayerWrap').style.display = 'flex';
    tvFrameHistPush();
  }
  function stopFrame(){
    var f = document.getElementById('tvFrame');
    var ext = document.getElementById('tvSiteBtn');
    if(ext) ext.style.display = 'none';
    S.frameSrc = '';
    if(!f) return;
    try{ f.src = 'about:blank'; }catch(e){ __swallow(e, 'tv:frame-blank'); }
    if(f.parentNode) f.parentNode.removeChild(f);
    tvFrameHistUnwind();
  }
  /* v-tv-dubaiplus-frame (مراجعة، مُعاد إنتاجه في Chrome): كلّ تنقّل داخل الإطار (تسجيل الدخول، تبديل قناة في دبي+) يضيف
   * مدخلًا في تاريخ الصفحة كلّها ويبقى بعد إزالة الإطار — فكان زرّ الرجوع لا يفعل شيئًا مرّة لكلّ تنقّل، و✕ يستهلك مدخلًا ميّتًا
   * بدل مدخل القسم. العلاج: عند فتح الإطار نضع فوق مدخل القسم (v-back-layers) نسخةً منه بعلامة omranTvFrame؛ عند إغلاقه نرجع
   * خطوة خطوة حتّى يصل popstate (نزلنا عن النسخة) — المدخلات الميّتة تصير أماميّة يمحوها أوّل pushState. خطوة واحدة كلّ مهلة
   * وتوقّف عند أوّل popstate: لا نتجاوز مدخل القسم حتّى لو رجع المستخدم داخل الإطار. أثناء الرجوع __omranBackHold يوقف مزامنة
   * v-back-layers (✕ يخفي القسم فورًا ولا يسابق رجوعُه رجوعَنا)، وفي آخره نطلب مزامنته. ورجوع الجهاز من النسخة نفسها يعيد للشبكة بدل أن يضيع. */
  var tvFH = null, tvFHBusy = false, tvFHPend = false;
  function tvHistState(){ try{ return history.state; }catch(e){ __swallow(e, 'tv:fh-state'); return null; } }
  function tvFrameHistPush(){
    if(tvFHBusy){ tvFHPend = true; return; }
    if(tvFH) return;
    var st = tvHistState();
    if(!st || st.omranTool !== 'omranTvShell') return;   /* مدخل القسم وحده — غيره ليس لنا */
    try{ history.pushState(Object.assign({}, st, { omranTvFrame: 1 }), '', location.href); tvFH = { len: history.length }; }
    catch(e){ __swallow(e, 'tv:fh-push'); }
  }
  function tvFHDone(){
    tvFHBusy = false;
    window.__omranBackHold = false;
    if(tvFHPend){ tvFHPend = false; if(document.getElementById('tvFrame')) tvFrameHistPush(); }
    try{ if(window.omranSwipeBack && window.omranSwipeBack.sync) window.omranSwipeBack.sync(); }catch(e){ __swallow(e, 'tv:fh-sync'); }
  }
  function tvFrameHistUnwind(){
    var h = tvFH; tvFH = null; tvFHPend = false;
    var st = tvHistState();
    if(!h || tvFHBusy || !st || !st.omranTvFrame) return;  /* لسنا فوق النسخة: لا رجوع */
    tvFHBusy = true;
    window.__omranBackHold = true;       /* v-back-layers ينتظر رجوعنا ثمّ يزامن (لا رجوعان متسابقان) */
    var left = Math.max(0, history.length - h.len) + 2, t = 0, over = false;
    function end(){ if(over) return; over = true; clearTimeout(t); window.removeEventListener('popstate', end); tvFHDone(); }
    window.addEventListener('popstate', end);
    (function step(){
      if(over) return;
      if(left-- <= 0){ end(); return; }
      try{ history.back(); }catch(e){ __swallow(e, 'tv:fh-back'); end(); return; }
      t = setTimeout(step, 250);
    })();
  }
  /* رجوع الجهاز وهو على النسخة بلا تنقّل داخل الإطار: نزلنا لمدخل القسم — أغلق الإطار وارجع للشبكة */
  window.addEventListener('popstate', function(){
    if(tvFHBusy || !tvFH || !document.getElementById('tvFrame')) return;
    var st = tvHistState();
    if(st && st.omranTvFrame) return;
    tvFH = null;
    stopByUser();
  });
  function stopPlayer(){
    var el = shell();
    stopHls();                             /* v-tv-hls */
    stopFrame();                           /* v-tv-dubaiplus-frame */
    el.querySelector('#tvPlayerWrap').style.display = 'none';
    el.querySelector('#tvBrowse').style.display = 'flex';
  }

  function openTv(){
    var el = shell();
    el.dir = tvDir();
    applyTvLang();
    renderChips();
    renderGrid();
    el.style.display = 'flex';
    if(TV_STATUS === null){
      statusP().then(function(){ if(el.style.display === 'flex'){ renderChips(); renderGrid(); } });
    }
    if(TV_M3U === null){
      /* v-tv-hls: روابط البث المباشر — تصل وتُحدَّث الشبكة والأزرار */
      loadStreams().then(function(){ if(el.style.display === 'flex'){ renderChips(); renderGrid(); } });
    }
  }
  function closeTv(){
    stopByUser();
    var el = document.getElementById('omranTvShell');
    if(el) el.style.display = 'none';
  }

  /* v660: تبديل اللغة أثناء فتح القسم — كلّ نصّ واتجاه يتبع فورًا. */
  function applyTvLang(){
    var el = document.getElementById('omranTvShell'); if(!el) return;
    el.dir = tvDir();
    var q = el.querySelector('#tvTitleTxt'); if(q) q.textContent = tvT('tvTitle', '📺 تلفزيون', '📺 TV');
    q = el.querySelector('#tvBack'); if(q) q.textContent = tvBackLbl();
    q = el.querySelector('#tvSearch'); if(q) q.placeholder = '🔍 ' + tvT('tvSearchPh', 'ابحث عن قناة...', 'Search channels...');
    q = el.querySelector('#tvNowName'); if(q && S.nowName) q.textContent = tvChName(S.nowName);
    q = el.querySelector('#tvSiteBtn'); if(q) q.textContent = '↗ ' + tvT('tvOfficial', 'المنصة الرسمية', 'Official site');
    try{ renderChips(); }catch(e){ __swallow(e, 'tv:relang-chips'); }
    try{ var br = el.querySelector('#tvBrowse'); if(br && br.style.display !== 'none') renderGrid(); }catch(e){ __swallow(e, 'tv:relang-grid'); }
  }
  try{
    var _tvAL = window.applyLanguage;
    if(typeof _tvAL === 'function'){
      window.applyLanguage = function(){
        var r = _tvAL.apply(this, arguments);
        try{ applyTvLang(); }catch(e){ __swallow(e, 'tv:relang-hook'); }
        return r;
      };
    }
  }catch(e){ __swallow(e, 'tv:hook'); }
  var _tvSeenLang = null;
  setInterval(function(){
    var el = document.getElementById('omranTvShell');
    if(!el || el.style.display !== 'flex') return;
    var L = tvLang(); if(L === _tvSeenLang) return;
    _tvSeenLang = L; try{ applyTvLang(); }catch(e){ __swallow(e, 'tv:relang-tick'); }
  }, 700);

  var btn = document.getElementById('btnOmranTV');
  if(btn) btn.onclick = openTv;
  window.omranTv = { open: openTv, close: closeTv };
})();
