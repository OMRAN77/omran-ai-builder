/* v-rab3-sit (المالك ٢٥ ديسمبر: «ابدأ بالجلسة والأسئلة»): أسئلة «أسئلة وتحدّي» في «غرفة الربع» (room.html) — بلا خادم ولا كلفة.
   صاحب الجلسة يصنع الأسئلة (make) ويرسل السؤال رموزًا لا نصًّا ({ k, v, o })، وكلّ جهاز يكتبه بلغته هو: ربع بلغات مختلفة يلعبون السؤال نفسه.
   الجواب (ok) لا يُرسل قبل الكشف. الأنواع:
     gen   سؤال عامّ من ٣٠ مكتوبة بـ١٤ لغة، أجوبتها أرقام      odd   أيّ واحد مختلف (رموز)        count  كم رمزًا هنا
     code  مفتاح أيّ دولة      cont  أيّ دولة في هذه القارّة      area  أيّها أكبر مساحة        math   حساب
   أسماء الدول والقارّات من المتصفّح نفسه (Intl.DisplayNames). */
(function (root) {
  'use strict';
  // [الجواب الصحيح، ثلاثة خاطئة] لأسئلة TEXT بالترتيب نفسه
  var GEN = [[7, 5, 6, 8], [3, 1, 2, 4], [8, 6, 10, 12], [11, 9, 10, 12], [366, 364, 365, 367], [8, 7, 9, 10], [7, 5, 6, 8], [4, 3, 5, 6], [206, 186, 226, 306], [1440, 1240, 1400, 1640],
    [64, 49, 81, 100], [6, 4, 8, 10], [5, 4, 6, 7], [1969, 1959, 1965, 1972], [2010, 2008, 2012, 2014], [100, 80, 90, 120], [6, 5, 7, 8], [88, 76, 82, 96], [28, 24, 26, 30], [26, 24, 25, 28],
    [5, 4, 6, 7], [4, 2, 3, 5], [42, 36, 40, 50], [6, 5, 7, 8], [2022, 2018, 2020, 2024], [90, 80, 100, 120], [52, 48, 50, 54], [7, 5, 6, 8], [4, 2, 6, 8], [6, 5, 7, 8]];
  var TEXT = {
    ar: ['كم عدد إمارات دولة الإمارات؟', 'كم قلب عند الأخطبوط؟', 'كم رجل عند العنكبوت؟', 'كم لاعب من كل فريق في ملعب كرة القدم؟', 'كم يوم في السنة الكبيسة؟', 'كم كوكب في المجموعة الشمسية؟', 'كم لون في قوس قزح؟', 'كم وتر في الكمان؟', 'كم عظمة في جسم الإنسان البالغ؟', 'كم دقيقة في اليوم؟',
      'كم مربّع في رقعة الشطرنج؟', 'كم رجل عند النملة؟', 'كم لاعب من كل فريق في ملعب كرة السلة؟', 'في أي سنة مشى أول إنسان على القمر؟', 'في أي سنة افتتح برج خليفة؟', 'عند كم درجة مئوية يغلي الماء على مستوى البحر؟', 'كم ضلع في الشكل السداسي؟', 'كم مفتاح في البيانو الكامل؟', 'كم حرف في الأبجدية العربية؟', 'كم حرف في الأبجدية الإنجليزية؟',
      'كم حلقة في شعار الأولمبياد؟', 'كم حجرة في قلب الإنسان؟', 'كم كيلومتر تقريبًا طول الماراثون؟', 'كم صفر في المليون؟', 'في أي سنة استضافت قطر كأس العالم؟', 'كم دقيقة مباراة كرة القدم بدون الوقت الضائع؟', 'كم ورقة في الكوتشينة بدون الجوكر؟', 'كم شهر في السنة فيه 31 يوم؟', 'كم جناح عند النحلة؟', 'كم دولة في مجلس التعاون الخليجي؟'],
    en: ['How many emirates are in the UAE?', 'How many hearts does an octopus have?', 'How many legs does a spider have?', 'How many players per team are on a football (soccer) pitch?', 'How many days are in a leap year?', 'How many planets are in the solar system?', 'How many colours are in a rainbow?', 'How many strings does a violin have?', 'How many bones does an adult human have?', 'How many minutes are in a day?',
      'How many squares are on a chessboard?', 'How many legs does an ant have?', 'How many players per team are on a basketball court?', 'In which year did a human first walk on the Moon?', 'In which year did the Burj Khalifa open?', 'At how many °C does water boil at sea level?', 'How many sides does a hexagon have?', 'How many keys does a full piano have?', 'How many letters are in the Arabic alphabet?', 'How many letters are in the English alphabet?',
      'How many rings are in the Olympic logo?', 'How many chambers does the human heart have?', 'About how many kilometres is a marathon?', 'How many zeros are in one million?', 'In which year did Qatar host the World Cup?', 'How many minutes is a football match, without added time?', 'How many cards are in a deck without jokers?', 'How many months have 31 days?', 'How many wings does a bee have?', 'How many countries are in the GCC?'],
    fr: ['Combien d\'émirats comptent les Émirats arabes unis ?', 'Combien de cœurs a une pieuvre ?', 'Combien de pattes a une araignée ?', 'Combien de joueurs par équipe sur un terrain de football ?', 'Combien de jours compte une année bissextile ?', 'Combien de planètes compte le système solaire ?', 'Combien de couleurs a l\'arc-en-ciel ?', 'Combien de cordes a un violon ?', 'Combien d\'os a un adulte ?', 'Combien de minutes dans une journée ?',
      'Combien de cases a un échiquier ?', 'Combien de pattes a une fourmi ?', 'Combien de joueurs par équipe sur un terrain de basket ?', 'En quelle année a-t-on marché sur la Lune pour la première fois ?', 'En quelle année le Burj Khalifa a-t-il ouvert ?', 'À combien de °C l\'eau bout-elle au niveau de la mer ?', 'Combien de côtés a un hexagone ?', 'Combien de touches a un piano complet ?', 'Combien de lettres a l\'alphabet arabe ?', 'Combien de lettres a l\'alphabet anglais ?',
      'Combien d\'anneaux a le logo olympique ?', 'Combien de cavités a le cœur humain ?', 'Un marathon fait environ combien de kilomètres ?', 'Combien de zéros dans un million ?', 'En quelle année le Qatar a-t-il accueilli la Coupe du monde ?', 'Combien de minutes dure un match de football, sans temps additionnel ?', 'Combien de cartes dans un jeu sans jokers ?', 'Combien de mois ont 31 jours ?', 'Combien d\'ailes a une abeille ?', 'Combien de pays compte le Conseil de coopération du Golfe ?'],
    es: ['¿Cuántos emiratos tienen los Emiratos Árabes Unidos?', '¿Cuántos corazones tiene un pulpo?', '¿Cuántas patas tiene una araña?', '¿Cuántos jugadores por equipo hay en un campo de fútbol?', '¿Cuántos días tiene un año bisiesto?', '¿Cuántos planetas hay en el sistema solar?', '¿Cuántos colores tiene el arcoíris?', '¿Cuántas cuerdas tiene un violín?', '¿Cuántos huesos tiene un adulto?', '¿Cuántos minutos tiene un día?',
      '¿Cuántas casillas tiene un tablero de ajedrez?', '¿Cuántas patas tiene una hormiga?', '¿Cuántos jugadores por equipo hay en una cancha de baloncesto?', '¿En qué año pisó la Luna el primer ser humano?', '¿En qué año se inauguró el Burj Khalifa?', '¿A cuántos °C hierve el agua a nivel del mar?', '¿Cuántos lados tiene un hexágono?', '¿Cuántas teclas tiene un piano completo?', '¿Cuántas letras tiene el alfabeto árabe?', '¿Cuántas letras tiene el alfabeto inglés?',
      '¿Cuántos anillos tiene el logo olímpico?', '¿Cuántas cavidades tiene el corazón humano?', '¿Cuántos kilómetros tiene un maratón, más o menos?', '¿Cuántos ceros tiene un millón?', '¿En qué año organizó Catar el Mundial?', '¿Cuántos minutos dura un partido de fútbol, sin el tiempo añadido?', '¿Cuántas cartas tiene una baraja inglesa sin comodines?', '¿Cuántos meses tienen 31 días?', '¿Cuántas alas tiene una abeja?', '¿Cuántos países forman el Consejo de Cooperación del Golfo?'],
    tr: ['Birleşik Arap Emirlikleri\'nde kaç emirlik var?', 'Ahtapotun kaç kalbi var?', 'Örümceğin kaç bacağı var?', 'Futbol sahasında her takımdan kaç oyuncu olur?', 'Artık yıl kaç gündür?', 'Güneş Sistemi\'nde kaç gezegen var?', 'Gökkuşağında kaç renk var?', 'Kemanın kaç teli var?', 'Yetişkin bir insanda kaç kemik var?', 'Bir günde kaç dakika var?',
      'Satranç tahtasında kaç kare var?', 'Karıncanın kaç bacağı var?', 'Basketbol sahasında her takımdan kaç oyuncu olur?', 'İnsan Ay\'da ilk kez hangi yıl yürüdü?', 'Burj Khalifa hangi yıl açıldı?', 'Su deniz seviyesinde kaç °C\'de kaynar?', 'Altıgenin kaç kenarı var?', 'Tam bir piyanoda kaç tuş var?', 'Arap alfabesinde kaç harf var?', 'İngiliz alfabesinde kaç harf var?',
      'Olimpiyat logosunda kaç halka var?', 'İnsan kalbinde kaç odacık var?', 'Maraton yaklaşık kaç kilometredir?', 'Bir milyonda kaç sıfır var?', 'Katar Dünya Kupası\'na hangi yıl ev sahipliği yaptı?', 'Futbol maçı uzatma dakikaları hariç kaç dakikadır?', 'Jokersiz bir destede kaç kart var?', 'Kaç ay 31 gün çeker?', 'Arının kaç kanadı var?', 'Körfez İşbirliği Konseyi\'nde kaç ülke var?'],
    ru: ['Сколько эмиратов в ОАЭ?', 'Сколько сердец у осьминога?', 'Сколько ног у паука?', 'Сколько игроков от каждой команды на футбольном поле?', 'Сколько дней в високосном году?', 'Сколько планет в Солнечной системе?', 'Сколько цветов в радуге?', 'Сколько струн у скрипки?', 'Сколько костей у взрослого человека?', 'Сколько минут в сутках?',
      'Сколько клеток на шахматной доске?', 'Сколько ног у муравья?', 'Сколько игроков от каждой команды на баскетбольной площадке?', 'В каком году человек впервые ступил на Луну?', 'В каком году открылась Бурдж-Халифа?', 'При скольких °C кипит вода на уровне моря?', 'Сколько сторон у шестиугольника?', 'Сколько клавиш у полного пианино?', 'Сколько букв в арабском алфавите?', 'Сколько букв в английском алфавите?',
      'Сколько колец в олимпийской эмблеме?', 'Сколько камер в сердце человека?', 'Сколько примерно километров в марафоне?', 'Сколько нулей в миллионе?', 'В каком году Катар принимал чемпионат мира по футболу?', 'Сколько минут длится футбольный матч без добавленного времени?', 'Сколько карт в полной колоде без джокеров?', 'В скольких месяцах 31 день?', 'Сколько крыльев у пчелы?', 'Сколько стран в Совете сотрудничества арабских государств Залива?'],
    zh: ['阿联酋由几个酋长国组成？', '章鱼有几颗心脏？', '蜘蛛有几条腿？', '足球场上每队有几名球员？', '闰年有多少天？', '太阳系有几颗行星？', '彩虹有几种颜色？', '小提琴有几根弦？', '成年人有多少块骨头？', '一天有多少分钟？',
      '国际象棋棋盘有多少个格子？', '蚂蚁有几条腿？', '篮球场上每队有几名球员？', '人类哪一年首次登上月球？', '哈利法塔哪一年开放？', '海平面上水在多少摄氏度沸腾？', '六边形有几条边？', '标准钢琴有多少个琴键？', '阿拉伯语字母表有多少个字母？', '英语字母表有多少个字母？',
      '奥运会标志有几个环？', '人的心脏有几个腔？', '马拉松大约多少公里？', '一百万有几个零？', '卡塔尔哪一年举办了世界杯？', '一场足球比赛不算补时有多少分钟？', '一副扑克牌不算大小王有多少张？', '一年有几个月是31天？', '蜜蜂有几只翅膀？', '海湾合作委员会有几个国家？'],
    hi: ['संयुक्त अरब अमीरात में कितने अमीरात हैं?', 'ऑक्टोपस के कितने दिल होते हैं?', 'मकड़ी के कितने पैर होते हैं?', 'फ़ुटबॉल मैदान पर हर टीम के कितने खिलाड़ी होते हैं?', 'लीप वर्ष में कितने दिन होते हैं?', 'सौर मंडल में कितने ग्रह हैं?', 'इंद्रधनुष में कितने रंग होते हैं?', 'वायलिन में कितने तार होते हैं?', 'वयस्क इंसान के शरीर में कितनी हड्डियाँ होती हैं?', 'एक दिन में कितने मिनट होते हैं?',
      'शतरंज के बोर्ड पर कितने खाने होते हैं?', 'चींटी के कितने पैर होते हैं?', 'बास्केटबॉल कोर्ट पर हर टीम के कितने खिलाड़ी होते हैं?', 'इंसान पहली बार चाँद पर किस साल चला?', 'बुर्ज ख़लीफ़ा किस साल खुला?', 'समुद्र तल पर पानी कितने °C पर उबलता है?', 'षट्भुज की कितनी भुजाएँ होती हैं?', 'पूरे पियानो में कितनी कुंजियाँ होती हैं?', 'अरबी वर्णमाला में कितने अक्षर हैं?', 'अंग्रेज़ी वर्णमाला में कितने अक्षर हैं?',
      'ओलंपिक चिह्न में कितने छल्ले हैं?', 'इंसान के दिल में कितने कक्ष होते हैं?', 'मैराथन लगभग कितने किलोमीटर की होती है?', 'दस लाख (एक मिलियन) में कितने शून्य होते हैं?', 'क़तर ने किस साल फ़ुटबॉल विश्व कप की मेज़बानी की?', 'अतिरिक्त समय के बिना फ़ुटबॉल मैच कितने मिनट का होता है?', 'जोकर के बिना ताश की गड्डी में कितने पत्ते होते हैं?', 'कितने महीनों में 31 दिन होते हैं?', 'मधुमक्खी के कितने पंख होते हैं?', 'खाड़ी सहयोग परिषद (GCC) में कितने देश हैं?'],
    ur: ['متحدہ عرب امارات میں کتنی امارات ہیں؟', 'آکٹوپس کے کتنے دل ہوتے ہیں؟', 'مکڑی کی کتنی ٹانگیں ہوتی ہیں؟', 'فٹبال کے میدان میں ہر ٹیم کے کتنے کھلاڑی ہوتے ہیں؟', 'لیپ سال میں کتنے دن ہوتے ہیں؟', 'نظامِ شمسی میں کتنے سیارے ہیں؟', 'قوسِ قزح میں کتنے رنگ ہوتے ہیں؟', 'وائلن میں کتنے تار ہوتے ہیں؟', 'بالغ انسان کے جسم میں کتنی ہڈیاں ہوتی ہیں؟', 'ایک دن میں کتنے منٹ ہوتے ہیں؟',
      'شطرنج کی بساط پر کتنے خانے ہوتے ہیں؟', 'چیونٹی کی کتنی ٹانگیں ہوتی ہیں؟', 'باسکٹ بال کورٹ پر ہر ٹیم کے کتنے کھلاڑی ہوتے ہیں؟', 'انسان پہلی بار چاند پر کس سال چلا؟', 'برج خلیفہ کس سال کھلا؟', 'سطحِ سمندر پر پانی کتنے °C پر ابلتا ہے؟', 'مسدس کے کتنے ضلعے ہوتے ہیں؟', 'مکمل پیانو میں کتنی کیز ہوتی ہیں؟', 'عربی حروفِ تہجی میں کتنے حروف ہیں؟', 'انگریزی حروفِ تہجی میں کتنے حروف ہیں؟',
      'اولمپک نشان میں کتنے دائرے ہیں؟', 'انسانی دل میں کتنے خانے ہوتے ہیں؟', 'میراتھن تقریباً کتنے کلومیٹر کی ہوتی ہے؟', 'ایک ملین میں کتنے صفر ہوتے ہیں؟', 'قطر نے فٹبال ورلڈ کپ کی میزبانی کس سال کی؟', 'اضافی وقت کے بغیر فٹبال میچ کتنے منٹ کا ہوتا ہے؟', 'جوکر کے بغیر تاش کی گڈی میں کتنے پتے ہوتے ہیں؟', 'کتنے مہینوں میں 31 دن ہوتے ہیں؟', 'شہد کی مکھی کے کتنے پر ہوتے ہیں؟', 'خلیج تعاون کونسل میں کتنے ملک ہیں؟'],
    bn: ['সংযুক্ত আরব আমিরাতে কয়টি আমিরাত আছে?', 'অক্টোপাসের কয়টি হৃৎপিণ্ড?', 'মাকড়সার কয়টি পা?', 'ফুটবল মাঠে প্রতি দলে কতজন খেলোয়াড় থাকে?', 'অধিবর্ষে কত দিন?', 'সৌরজগতে কয়টি গ্রহ?', 'রংধনুতে কয়টি রং?', 'বেহালায় কয়টি তার?', 'প্রাপ্তবয়স্ক মানুষের শরীরে কয়টি হাড়?', 'এক দিনে কত মিনিট?',
      'দাবার বোর্ডে কয়টি ঘর?', 'পিঁপড়ার কয়টি পা?', 'বাস্কেটবল কোর্টে প্রতি দলে কতজন খেলোয়াড় থাকে?', 'মানুষ প্রথম কোন সালে চাঁদে হাঁটে?', 'বুর্জ খলিফা কোন সালে চালু হয়?', 'সমুদ্রপৃষ্ঠে পানি কত °C তাপমাত্রায় ফোটে?', 'ষড়ভুজের কয়টি বাহু?', 'পূর্ণ পিয়ানোতে কয়টি কি?', 'আরবি বর্ণমালায় কয়টি বর্ণ?', 'ইংরেজি বর্ণমালায় কয়টি বর্ণ?',
      'অলিম্পিক প্রতীকে কয়টি বলয়?', 'মানুষের হৃৎপিণ্ডে কয়টি প্রকোষ্ঠ?', 'ম্যারাথন প্রায় কত কিলোমিটার?', 'দশ লাখে (এক মিলিয়নে) কয়টি শূন্য?', 'কাতার কোন সালে বিশ্বকাপ আয়োজন করে?', 'যোগ করা সময় ছাড়া ফুটবল ম্যাচ কত মিনিটের?', 'জোকার ছাড়া এক প্যাকেট তাসে কয়টি তাস?', 'কয়টি মাসে ৩১ দিন?', 'মৌমাছির কয়টি ডানা?', 'উপসাগরীয় সহযোগিতা পরিষদে (GCC) কয়টি দেশ?'],
    ne: ['संयुक्त अरब इमिरेट्समा कति वटा इमिरेट छन्?', 'अक्टोपसका कति वटा मुटु हुन्छन्?', 'माकुराका कति वटा खुट्टा हुन्छन्?', 'फुटबल मैदानमा प्रत्येक टोलीका कति खेलाडी हुन्छन्?', 'लिप वर्षमा कति दिन हुन्छन्?', 'सौर्यमण्डलमा कति ग्रह छन्?', 'इन्द्रेणीमा कति रङ हुन्छन्?', 'भायोलिनमा कति तार हुन्छन्?', 'वयस्क मानिसको शरीरमा कति हड्डी हुन्छन्?', 'एक दिनमा कति मिनेट हुन्छन्?',
      'चेसबोर्डमा कति कोठा हुन्छन्?', 'कमिलाका कति वटा खुट्टा हुन्छन्?', 'बास्केटबल कोर्टमा प्रत्येक टोलीका कति खेलाडी हुन्छन्?', 'मानिस पहिलो पटक कुन सालमा चन्द्रमामा हिँड्यो?', 'बुर्ज खलिफा कुन सालमा खुल्यो?', 'समुद्री सतहमा पानी कति °C मा उम्लिन्छ?', 'षट्भुजका कति भुजा हुन्छन्?', 'पूरा पियानोमा कति वटा की हुन्छन्?', 'अरबी वर्णमालामा कति अक्षर छन्?', 'अङ्ग्रेजी वर्णमालामा कति अक्षर छन्?',
      'ओलम्पिक चिन्हमा कति वटा रिङ छन्?', 'मानिसको मुटुमा कति कोठा हुन्छन्?', 'म्याराथन लगभग कति किलोमिटरको हुन्छ?', 'दश लाखमा कति वटा शून्य हुन्छन्?', 'कतारले कुन सालमा विश्वकप आयोजना गर्‍यो?', 'थप समय बाहेक फुटबल खेल कति मिनेटको हुन्छ?', 'जोकर बाहेक तासको गड्डीमा कति पत्ता हुन्छन्?', 'कति महिनामा ३१ दिन हुन्छन्?', 'मौरीका कति वटा पखेटा हुन्छन्?', 'खाडी सहयोग परिषद् (GCC) मा कति देश छन्?'],
    ml: ['യുഎഇയിൽ എത്ര എമിറേറ്റുകളുണ്ട്?', 'നീരാളിക്ക് എത്ര ഹൃദയങ്ങളുണ്ട്?', 'ചിലന്തിക്ക് എത്ര കാലുകളുണ്ട്?', 'ഫുട്ബോൾ മൈതാനത്ത് ഓരോ ടീമിലും എത്ര കളിക്കാരുണ്ട്?', 'അധിവർഷത്തിൽ എത്ര ദിവസമുണ്ട്?', 'സൗരയൂഥത്തിൽ എത്ര ഗ്രഹങ്ങളുണ്ട്?', 'മഴവില്ലിൽ എത്ര നിറങ്ങളുണ്ട്?', 'വയലിനിൽ എത്ര കമ്പികളുണ്ട്?', 'മുതിർന്ന മനുഷ്യന്റെ ശരീരത്തിൽ എത്ര അസ്ഥികളുണ്ട്?', 'ഒരു ദിവസത്തിൽ എത്ര മിനിറ്റുണ്ട്?',
      'ചെസ്സ് ബോർഡിൽ എത്ര കളങ്ങളുണ്ട്?', 'ഉറുമ്പിന് എത്ര കാലുകളുണ്ട്?', 'ബാസ്കറ്റ്ബോൾ കോർട്ടിൽ ഓരോ ടീമിലും എത്ര കളിക്കാരുണ്ട്?', 'മനുഷ്യൻ ആദ്യമായി ചന്ദ്രനിൽ നടന്നത് ഏത് വർഷം?', 'ബുർജ് ഖലീഫ തുറന്നത് ഏത് വർഷം?', 'സമുദ്രനിരപ്പിൽ വെള്ളം എത്ര °C-ൽ തിളയ്ക്കും?', 'ഷഡ്ഭുജത്തിന് എത്ര വശങ്ങളുണ്ട്?', 'പൂർണ്ണ പിയാനോയിൽ എത്ര കീകളുണ്ട്?', 'അറബി അക്ഷരമാലയിൽ എത്ര അക്ഷരങ്ങളുണ്ട്?', 'ഇംഗ്ലീഷ് അക്ഷരമാലയിൽ എത്ര അക്ഷരങ്ങളുണ്ട്?',
      'ഒളിമ്പിക് ചിഹ്നത്തിൽ എത്ര വളയങ്ങളുണ്ട്?', 'മനുഷ്യഹൃദയത്തിന് എത്ര അറകളുണ്ട്?', 'മാരത്തൺ ഏകദേശം എത്ര കിലോമീറ്ററാണ്?', 'പത്ത് ലക്ഷത്തിൽ എത്ര പൂജ്യങ്ങളുണ്ട്?', 'ഖത്തർ ലോകകപ്പിന് ആതിഥ്യം വഹിച്ചത് ഏത് വർഷം?', 'അധികസമയം കൂടാതെ ഫുട്ബോൾ മത്സരം എത്ര മിനിറ്റാണ്?', 'ജോക്കർ ഇല്ലാതെ ഒരു സെറ്റ് ചീട്ടിൽ എത്ര ചീട്ടുകളുണ്ട്?', 'എത്ര മാസങ്ങൾക്ക് 31 ദിവസമുണ്ട്?', 'തേനീച്ചയ്ക്ക് എത്ര ചിറകുകളുണ്ട്?', 'ഗൾഫ് സഹകരണ കൗൺസിലിൽ (GCC) എത്ര രാജ്യങ്ങളുണ്ട്?'],
    id: ['Ada berapa emirat di Uni Emirat Arab?', 'Berapa jumlah jantung gurita?', 'Berapa jumlah kaki laba-laba?', 'Berapa pemain tiap tim di lapangan sepak bola?', 'Berapa hari dalam tahun kabisat?', 'Ada berapa planet di tata surya?', 'Ada berapa warna pelangi?', 'Berapa jumlah senar biola?', 'Berapa jumlah tulang orang dewasa?', 'Berapa menit dalam sehari?',
      'Berapa jumlah kotak di papan catur?', 'Berapa jumlah kaki semut?', 'Berapa pemain tiap tim di lapangan basket?', 'Tahun berapa manusia pertama kali berjalan di Bulan?', 'Tahun berapa Burj Khalifa dibuka?', 'Pada suhu berapa °C air mendidih di permukaan laut?', 'Berapa jumlah sisi segi enam?', 'Berapa jumlah tuts piano lengkap?', 'Ada berapa huruf dalam abjad Arab?', 'Ada berapa huruf dalam abjad Inggris?',
      'Ada berapa cincin di logo Olimpiade?', 'Ada berapa ruang di jantung manusia?', 'Kira-kira berapa kilometer jarak maraton?', 'Ada berapa angka nol dalam satu juta?', 'Tahun berapa Qatar menjadi tuan rumah Piala Dunia?', 'Berapa menit pertandingan sepak bola tanpa waktu tambahan?', 'Berapa jumlah kartu remi tanpa joker?', 'Ada berapa bulan yang punya 31 hari?', 'Berapa jumlah sayap lebah?', 'Ada berapa negara di Dewan Kerja Sama Teluk (GCC)?'],
    fil: ['Ilan ang emirate sa United Arab Emirates?', 'Ilan ang puso ng pugita?', 'Ilan ang paa ng gagamba?', 'Ilang manlalaro ng bawat koponan ang nasa football (soccer) field?', 'Ilang araw ang nasa leap year?', 'Ilan ang planeta sa solar system?', 'Ilan ang kulay ng bahaghari?', 'Ilan ang kuwerdas ng biyolin?', 'Ilan ang buto ng taong nasa hustong gulang?', 'Ilang minuto ang nasa isang araw?',
      'Ilan ang parisukat sa chessboard?', 'Ilan ang paa ng langgam?', 'Ilang manlalaro ng bawat koponan ang nasa basketball court?', 'Anong taon unang nakalakad ang tao sa Buwan?', 'Anong taon binuksan ang Burj Khalifa?', 'Sa ilang °C kumukulo ang tubig sa antas ng dagat?', 'Ilan ang gilid ng hexagon?', 'Ilan ang tiklado ng kumpletong piano?', 'Ilan ang letra sa alpabetong Arabe?', 'Ilan ang letra sa alpabetong Ingles?',
      'Ilan ang singsing sa logo ng Olympics?', 'Ilan ang silid ng puso ng tao?', 'Mga ilang kilometro ang marathon?', 'Ilan ang zero sa isang milyon?', 'Anong taon ginanap sa Qatar ang World Cup?', 'Ilang minuto ang laro ng football, hindi kasama ang dagdag na oras?', 'Ilan ang baraha sa isang deck na walang joker?', 'Ilang buwan ang may 31 araw?', 'Ilan ang pakpak ng bubuyog?', 'Ilang bansa ang nasa Gulf Cooperation Council (GCC)?'],
  };
  // القوالب: {n} = القيمة (رمز، مفتاح، قارّة)
  var ASK = {
    ar: { odd: 'أي واحد مختلف؟', count: 'كم {n} هني؟', code: 'مفتاح أي دولة {n}؟', cont: 'أي دولة في {n}؟', area: 'أي دولة مساحتها أكبر؟' },
    en: { odd: 'Which one is different?', count: 'How many {n} are here?', code: 'Which country has the code {n}?', cont: 'Which country is in {n}?', area: 'Which country is the largest?' },
    fr: { odd: 'Lequel est différent ?', count: 'Combien de {n} ici ?', code: 'Quel pays a l\'indicatif {n} ?', cont: 'Quel pays est sur ce continent : {n} ?', area: 'Quel pays est le plus grand ?' },
    es: { odd: '¿Cuál es diferente?', count: '¿Cuántos {n} hay aquí?', code: '¿Qué país tiene el prefijo {n}?', cont: '¿Qué país está en {n}?', area: '¿Qué país es el más grande?' },
    tr: { odd: 'Hangisi farklı?', count: 'Burada kaç tane {n} var?', code: '{n} hangi ülkenin kodu?', cont: 'Hangi ülke bu kıtada: {n}?', area: 'Hangi ülke en büyük?' },
    ru: { odd: 'Что лишнее?', count: 'Сколько здесь {n}?', code: 'Чей телефонный код {n}?', cont: 'Какая страна на этом континенте: {n}?', area: 'Какая страна самая большая?' },
    zh: { odd: '哪一个不一样？', count: '这里有几个 {n}？', code: '{n} 是哪个国家的区号？', cont: '哪个国家在{n}？', area: '哪个国家面积最大？' },
    hi: { odd: 'इनमें से अलग कौन सा है?', count: 'यहाँ कितने {n} हैं?', code: '{n} किस देश का कोड है?', cont: 'कौन सा देश {n} में है?', area: 'सबसे बड़ा देश कौन सा है?' },
    ur: { odd: 'ان میں سے مختلف کون سا ہے؟', count: 'یہاں کتنے {n} ہیں؟', code: '{n} کس ملک کا کوڈ ہے؟', cont: 'کون سا ملک {n} میں ہے؟', area: 'سب سے بڑا ملک کون سا ہے؟' },
    bn: { odd: 'কোনটি আলাদা?', count: 'এখানে কয়টি {n} আছে?', code: '{n} কোন দেশের কোড?', cont: 'কোন দেশটি এই মহাদেশে: {n}?', area: 'কোন দেশটি সবচেয়ে বড়?' },
    ne: { odd: 'कुन चाहिँ फरक छ?', count: 'यहाँ कति वटा {n} छन्?', code: '{n} कुन देशको कोड हो?', cont: 'कुन देश {n} मा पर्छ?', area: 'सबैभन्दा ठूलो देश कुन हो?' },
    ml: { odd: 'വ്യത്യസ്തമായത് ഏത്?', count: 'ഇവിടെ എത്ര {n} ഉണ്ട്?', code: '{n} ഏത് രാജ്യത്തിന്റെ കോഡാണ്?', cont: 'ഈ ഭൂഖണ്ഡത്തിലുള്ള രാജ്യം ഏത്: {n}?', area: 'ഏറ്റവും വലിയ രാജ്യം ഏത്?' },
    id: { odd: 'Mana yang berbeda?', count: 'Ada berapa {n} di sini?', code: 'Negara mana yang kodenya {n}?', cont: 'Negara mana yang ada di {n}?', area: 'Negara mana yang paling luas?' },
    fil: { odd: 'Alin ang naiiba?', count: 'Ilan ang {n} dito?', code: 'Aling bansa ang may code na {n}?', cont: 'Aling bansa ang nasa {n}?', area: 'Aling bansa ang pinakamalaki?' },
  };
  var ODD = [['🍎', '🍌', '🍇', '🍓', '🍊', '🍉'], ['🐪', '🐎', '🐈', '🐘', '🐒', '🐇'], ['🚗', '🚌', '🚑', '🚲', '🚜', '🚕'], ['⚽', '🏀', '🎾', '🏐', '🏈', '🎳'], ['😀', '😎', '😍', '😂', '😴', '😡']];
  var CODES = { AE: 971, SA: 966, KW: 965, QA: 974, BH: 973, OM: 968, EG: 20, JO: 962, LB: 961, IQ: 964, MA: 212, TN: 216, DZ: 213, TR: 90, IN: 91, PK: 92, BD: 880, NP: 977, PH: 63, ID: 62, FR: 33, ES: 34, IT: 39, DE: 49, GB: 44, CN: 86, JP: 81, KR: 82, BR: 55, MX: 52, AU: 61 };
  // قارّات بلا دولة على حدّين (لا مصر ولا تركيا ولا روسيا)؛ المفاتيح رموز UN M.49 التي يعرفها Intl
  var CONT = { '002': ['MA', 'KE', 'NG', 'GH', 'SN', 'TN', 'DZ', 'ET', 'TZ', 'ZA'], '142': ['JP', 'IN', 'TH', 'VN', 'KR', 'NP', 'PH', 'OM', 'PK'], '150': ['ES', 'IT', 'DE', 'PL', 'SE', 'NO', 'GR', 'BE'], '005': ['BR', 'AR', 'PE', 'CL', 'CO', 'UY'] };
  var AREA = { CA: 9985, CN: 9597, BR: 8516, AU: 7692, IN: 3287, AR: 2780, KZ: 2725, DZ: 2382, SA: 2150, MX: 1964, ID: 1905, EG: 1002, TR: 784, ES: 506, JP: 378, DE: 358, IT: 301, GB: 244, PT: 92, JO: 89, AE: 84, KW: 18, QA: 12 };      // ألف كم²
  var PLAN = ['gen', 'odd', 'gen', 'code', 'count', 'gen', 'cont', 'gen', 'math', 'gen', 'area', 'gen'];      // ترتيب الأنواع؛ العشرة الأولى جولة

  function int(rnd, a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
  function mix(rnd, list) { var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = int(rnd, 0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /** The question with its four choices shuffled; the first of `opts` is the right one. */
  function put(rnd, k, v, opts) { var o = mix(rnd, opts.map(String)); return { k: k, v: String(v), o: o, ok: o.indexOf(String(opts[0])) }; }
  /** Three wrong numbers near n, all different and not below lo. */
  function near(rnd, n, lo, steps) { var out = [n]; mix(rnd, steps).forEach(function (s) { if (out.length < 4 && n + s >= lo && out.indexOf(n + s) < 0) out.push(n + s); }); return out; }
  var MAKE = {
    odd: function (rnd) { var g = mix(rnd, ODD), a = mix(rnd, g[0]).slice(0, 3); return put(rnd, 'odd', '', [mix(rnd, g[1])[0]].concat(a)); },
    count: function (rnd) {
      var g = mix(rnd, ODD)[0], two = mix(rnd, g), n = int(rnd, 5, 10), rest = int(rnd, 6, 9), row = [];
      for (var i = 0; i < n; i++) row.push(two[0]);
      for (i = 0; i < rest; i++) row.push(two[1 + (i % 2)]);
      return put(rnd, 'count', two[0] + '|' + mix(rnd, row).join(' '), near(rnd, n, 2, [-2, -1, 1, 2, 3]));
    },
    code: function (rnd) { var c = mix(rnd, Object.keys(CODES)).slice(0, 4); return put(rnd, 'code', CODES[c[0]], c); },
    cont: function (rnd) { var k = mix(rnd, Object.keys(CONT)); return put(rnd, 'cont', k[0], [0, 1, 2, 3].map(function (i) { return mix(rnd, CONT[k[i]])[0]; })); },
    area: function (rnd) {      // the largest is at least half as large again as the next: no argument over close ones
      for (;;) { var c = mix(rnd, Object.keys(AREA)).slice(0, 4).sort(function (a, b) { return AREA[b] - AREA[a]; }); if (AREA[c[0]] >= AREA[c[1]] * 1.5) return put(rnd, 'area', '', c); }
    },
    math: function (rnd) { var a = int(rnd, 6, 12), b = int(rnd, 6, 12), n = a * b; return put(rnd, 'math', a + ' × ' + b, near(rnd, n, 2, [-a, a, -b, b, -10, 10, -2, 2])); },
  };
  /** A round of n questions. seen: the general questions used before (indexes) — new ones first, and the caller keeps the list. */
  function make(n, seen, rnd) {
    rnd = rnd || Math.random; seen = Array.isArray(seen) ? seen : [];
    var all = GEN.map(function (g, i) { return i; }), left = mix(rnd, all.filter(function (i) { return seen.indexOf(i) < 0; })), out = [];
    for (var i = 0; i < n; i++) {
      var k = PLAN[i % PLAN.length];
      if (k !== 'gen') { out.push(MAKE[k](rnd)); continue; }
      if (!left.length) { left = mix(rnd, all); seen.length = 0; }
      var g = left.pop(); seen.push(g); out.push(put(rnd, 'gen', g, GEN[g]));
    }
    return out;
  }
  function region(L, c) { try { return new Intl.DisplayNames([L, 'en'], { type: 'region' }).of(c) || c; } catch (e) { return c; /* an old browser: the code itself */ } }
  /** The question in language L: { text, show } — show: the emojis to count, or a sum, in big letters. */
  function text(q, L) {
    var a = ASK[L] || ASK.en, p = String(q.v).split('|');
    if (q.k === 'gen') return { text: (TEXT[L] || TEXT.en)[Number(q.v)] || '', show: '' };
    if (q.k === 'math') return { text: '', show: q.v + ' = ?' };
    if (q.k === 'count') return { text: a.count.replace('{n}', p[0]), show: p[1] || '' };
    if (q.k === 'code') return { text: a.code.replace('{n}', '\u2066+' + q.v + '\u2069'), show: '' };      // «+971» reads left to right inside Arabic too
    if (q.k === 'cont') return { text: a.cont.replace('{n}', region(L, q.v)), show: '' };
    return { text: a[q.k] || '', show: '' };
  }
  function label(q, i, L) { var o = q.o[i]; return q.k === 'code' || q.k === 'cont' || q.k === 'area' ? region(L, o) : o; }
  /** A question that came from the owner's page: only the known kinds and short values, or null. */
  function clean(q) {
    if (!q || typeof q !== 'object' || typeof q.v !== 'string' || q.v.length > 120 || !Array.isArray(q.o) || q.o.length !== 4) return null;
    if (q.k !== 'gen' && !Object.prototype.hasOwnProperty.call(MAKE, q.k)) return null;
    if (q.k === 'gen' && !GEN[Number(q.v)]) return null;
    if ((q.k === 'code' || q.k === 'cont' || q.k === 'area') && !q.o.every(function (c) { return /^[A-Z]{2}$/.test(c); })) return null;
    if (q.k === 'cont' && !Object.prototype.hasOwnProperty.call(CONT, q.v)) return null;
    if (!q.o.every(function (c) { return typeof c === 'string' && c.length > 0 && c.length <= 12; })) return null;
    return { k: q.k, v: q.v, o: q.o.slice() };
  }
  var api = { make: make, text: text, label: label, clean: clean, GEN: GEN, TEXT: TEXT, ASK: ASK, CODES: CODES, CONT: CONT, AREA: AREA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RoomQuiz = api;
})(typeof window !== 'undefined' ? window : this);
