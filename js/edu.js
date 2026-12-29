(function(){
'use strict';
/* ============ 🎓 التعليم (Edu Hub) — omran-ai-builder v306 ============ */
var LS_GUEST='eduHubLessons', LS_STREAK='eduHubStreak', LS_INTRO='eduHubIntroSeen';
var PALETTE=['#d4af37','#f1d98a','#b8902a','#e8a13c','#c98226','#f0be7a','#8c6a16','#b8860b']; /* v-gold-unify */
var RTL_LANGS=['ar','ur'];
function appLang(){ try{ return localStorage.getItem('aiapp_lang')||'ar'; }catch(e){ return 'ar'; } }
var I18N={
ar:{title:'التعليم',oldEdu:'🎬 صانع الفيديو والشرائح التعليميّة',upload:'ارفع محاضرة جديدة',uploadSub:'PDF أو صور أو DOCX',orPaste:'أو الصق نصًا',pastePh:'الصق نص المحاضرة هنا...',analyze:'حلّل المحاضرة',analyzing:'⏳ نحلل المحاضرة… قد يستغرق الأمر دقيقة',mySubjects:'📚 موادي',empty:'لا توجد دروس بعد — ارفع أول محاضرة وابدأ المذاكرة!',lessonsWord:'درس',summaryTab:'📄 الملخص',cardsTab:'🎴 بطاقات',quizTab:'✍️ اختبار',labTab:'🧪 تجربة حية',know:'أعرفه ✅',review:'أراجعه 🔄',tapFlip:'اضغط على البطاقة لقلبها',retry:'أعد الاختبار',yourScore:'نتيجتك',great:'ممتاز! أنت جاهز للامتحان 🌟',good:'جيد جدًا! راجع الأخطاء وستتقنها 💪',keepGoing:'بداية طيبة — راجع الملخص والبطاقات ثم أعد المحاولة 📖',del:'حذف',confirmDel:'حذف هذا الدرس نهائيًا؟',err:'حدث خطأ، حاول مرة أخرى.',guestNote:'أنت غير مسجّل — تُحفظ دروسك على هذا الجهاز فقط.',intro:'جديد: 🎓 التعليم — ارفع محاضرتك واحصل على ملخص وبطاقات واختبار',introBtn:'جرّبه الآن',hint:'💡 جرّب قسم «التعليم»: ارفع محاضرتك واحصل على ملخص وبطاقات واختبار تلقائيًا',docxFail:'تعذر قراءة ملف DOCX — جرّب حفظه كـ PDF ورفعه.',tooBig:'الملف كبير جدًا (الحد حوالي 10 ميغابايت).',cardsDone:'أنهيت كل البطاقات! 🎉',finish:'إنهاء',next:'التالي',streakWord:'يوم'},
en:{title:'Education',oldEdu:'🎬 Educational video & slides maker',upload:'Upload a new lecture',uploadSub:'PDF, images or DOCX',orPaste:'or paste text',pastePh:'Paste your lecture text here...',analyze:'Analyze lecture',analyzing:'⏳ Analyzing your lecture… this may take a minute',mySubjects:'📚 My subjects',empty:'No lessons yet — upload your first lecture to start studying!',lessonsWord:'lesson(s)',summaryTab:'📄 Summary',cardsTab:'🎴 Flashcards',quizTab:'✍️ Quiz',labTab:'🧪 Live Lab',know:'I know it ✅',review:'Review 🔄',tapFlip:'Tap the card to flip it',retry:'Retake quiz',yourScore:'Your score',great:'Excellent! You are exam-ready 🌟',good:'Very good! Review your mistakes and you will master it 💪',keepGoing:'Good start — review the summary and cards, then try again 📖',del:'Delete',confirmDel:'Delete this lesson permanently?',err:'Something went wrong, please try again.',guestNote:'You are not signed in — lessons are saved on this device only.',intro:'New: 🎓 Education — upload a lecture and get a summary, flashcards and a quiz',introBtn:'Try it now',hint:'💡 Try "Education": upload your lecture and get a summary, flashcards and a quiz automatically',docxFail:'Could not read the DOCX file — try saving it as PDF.',tooBig:'File too large (limit is about 10 MB).',cardsDone:'You finished all the cards! 🎉',finish:'Finish',next:'Next',streakWord:'day(s)'},
fr:{title:'Mes cours',oldEdu:'🎬 Créateur de vidéos et diapositives',upload:'Téléverser un nouveau cours',orPaste:'ou coller du texte',analyze:'Analyser le cours',analyzing:'⏳ Analyse du cours en cours…',mySubjects:'📚 Mes matières',empty:'Aucune leçon — téléversez votre premier cours !',summaryTab:'📄 Résumé',cardsTab:'🎴 Cartes',quizTab:'✍️ Quiz',know:'Je sais ✅',review:'À revoir 🔄',tapFlip:'Touchez la carte pour la retourner',retry:'Refaire le quiz',yourScore:'Votre score',great:'Excellent ! Vous êtes prêt 🌟',good:'Très bien ! Revoyez vos erreurs 💪',keepGoing:'Bon début — relisez le résumé puis réessayez 📖',del:'Supprimer',confirmDel:'Supprimer cette leçon ?',err:'Une erreur est survenue.',guestNote:'Non connecté — leçons enregistrées sur cet appareil.',intro:'Nouveau : 🎓 Mes cours — résumé, cartes et quiz automatiques',introBtn:'Essayer',hint:'💡 Essayez « Mes cours » : résumé, cartes et quiz automatiques',next:'Suivant',finish:'Terminer'},
hi:{title:'मेरे पाठ',oldEdu:'🎬 शैक्षिक वीडियो और स्लाइड निर्माता',upload:'नया लेक्चर अपलोड करें',orPaste:'या टेक्स्ट पेस्ट करें',analyze:'लेक्चर का विश्लेषण करें',analyzing:'⏳ लेक्चर का विश्लेषण हो रहा है…',mySubjects:'📚 मेरे विषय',empty:'अभी कोई पाठ नहीं — पहला लेक्चर अपलोड करें!',summaryTab:'📄 सारांश',cardsTab:'🎴 कार्ड',quizTab:'✍️ क्विज़',know:'आता है ✅',review:'दोहराना 🔄',tapFlip:'पलटने के लिए कार्ड पर टैप करें',retry:'क्विज़ दोबारा दें',yourScore:'आपका स्कोर',great:'शानदार! आप तैयार हैं 🌟',good:'बहुत अच्छा! गलतियाँ दोहराएँ 💪',keepGoing:'अच्छी शुरुआत — सारांश पढ़कर फिर कोशिश करें 📖',del:'हटाएँ',confirmDel:'यह पाठ हटाएँ?',err:'कुछ गलत हुआ, फिर कोशिश करें।',guestNote:'लॉगिन नहीं — पाठ इसी डिवाइस पर सहेजे जाते हैं।',intro:'नया: 🎓 मेरे पाठ — सारांश, कार्ड और क्विज़ अपने आप',introBtn:'आज़माएँ',hint:'💡 «मेरे पाठ» आज़माएँ: लेक्चर से सारांश, कार्ड और क्विज़',next:'आगे',finish:'समाप्त'},
ur:{title:'میرے اسباق',oldEdu:'🎬 تعلیمی ویڈیو اور سلائیڈ بنانے والا',upload:'نیا لیکچر اپ لوڈ کریں',orPaste:'یا متن پیسٹ کریں',analyze:'لیکچر کا تجزیہ کریں',analyzing:'⏳ لیکچر کا تجزیہ ہو رہا ہے…',mySubjects:'📚 میرے مضامین',empty:'ابھی کوئی سبق نہیں — پہلا لیکچر اپ لوڈ کریں!',summaryTab:'📄 خلاصہ',cardsTab:'🎴 کارڈز',quizTab:'✍️ کوئز',know:'آتا ہے ✅',review:'دہرانا 🔄',tapFlip:'پلٹنے کے لیے کارڈ پر ٹیپ کریں',retry:'کوئز دوبارہ دیں',yourScore:'آپ کا اسکور',great:'زبردست! آپ تیار ہیں 🌟',good:'بہت خوب! غلطیاں دہرائیں 💪',keepGoing:'اچھی شروعات — خلاصہ پڑھ کر دوبارہ کوشش کریں 📖',del:'حذف کریں',confirmDel:'یہ سبق حذف کریں؟',err:'کچھ غلط ہوا، دوبارہ کوشش کریں۔',guestNote:'لاگ اِن نہیں — اسباق صرف اسی ڈیوائس پر محفوظ ہوتے ہیں۔',intro:'نیا: 🎓 میرے اسباق — خلاصہ، کارڈز اور کوئز خودکار',introBtn:'آزمائیں',hint:'💡 «میرے اسباق» آزمائیں: لیکچر سے خلاصہ، کارڈز اور کوئز',next:'اگلا',finish:'ختم'},
bn:{title:'আমার পাঠ',oldEdu:'🎬 শিক্ষামূলক ভিডিও ও স্লাইড নির্মাতা',upload:'নতুন লেকচার আপলোড করুন',orPaste:'বা টেক্সট পেস্ট করুন',analyze:'লেকচার বিশ্লেষণ করুন',analyzing:'⏳ লেকচার বিশ্লেষণ চলছে…',mySubjects:'📚 আমার বিষয়',empty:'এখনও কোনো পাঠ নেই — প্রথম লেকচার আপলোড করুন!',summaryTab:'📄 সারাংশ',cardsTab:'🎴 কার্ড',quizTab:'✍️ কুইজ',know:'জানি ✅',review:'আবার 🔄',tapFlip:'উল্টাতে কার্ডে ট্যাপ করুন',retry:'আবার কুইজ দিন',yourScore:'আপনার স্কোর',great:'চমৎকার! আপনি প্রস্তুত 🌟',good:'খুব ভালো! ভুলগুলো দেখুন 💪',keepGoing:'ভালো শুরু — সারাংশ পড়ে আবার চেষ্টা করুন 📖',del:'মুছুন',confirmDel:'এই পাঠ মুছবেন?',err:'সমস্যা হয়েছে, আবার চেষ্টা করুন।',guestNote:'লগইন নেই — পাঠ এই ডিভাইসেই সংরক্ষিত।',intro:'নতুন: 🎓 আমার পাঠ — সারাংশ, কার্ড ও কুইজ স্বয়ংক্রিয়',introBtn:'চেষ্টা করুন',hint:'💡 «আমার পাঠ» দেখুন: লেকচার থেকে সারাংশ, কার্ড ও কুইজ',next:'পরবর্তী',finish:'শেষ'},
ne:{title:'मेरा पाठहरू',oldEdu:'🎬 शैक्षिक भिडियो र स्लाइड निर्माता',upload:'नयाँ लेक्चर अपलोड गर्नुहोस्',orPaste:'वा टेक्स्ट टाँस्नुहोस्',analyze:'लेक्चर विश्लेषण गर्नुहोस्',analyzing:'⏳ लेक्चर विश्लेषण हुँदैछ…',mySubjects:'📚 मेरा विषयहरू',empty:'अहिले कुनै पाठ छैन — पहिलो लेक्चर अपलोड गर्नुहोस्!',summaryTab:'📄 सारांश',cardsTab:'🎴 कार्ड',quizTab:'✍️ क्विज',know:'थाहा छ ✅',review:'दोहोर्‍याउने 🔄',tapFlip:'पल्टाउन कार्डमा ट्याप गर्नुहोस्',retry:'क्विज फेरि दिनुहोस्',yourScore:'तपाईंको स्कोर',great:'उत्कृष्ट! तपाईं तयार हुनुहुन्छ 🌟',good:'धेरै राम्रो! गल्ती हेर्नुहोस् 💪',keepGoing:'राम्रो सुरुवात — सारांश पढेर फेरि प्रयास गर्नुहोस् 📖',del:'हटाउनुहोस्',confirmDel:'यो पाठ हटाउने?',err:'केही गडबड भयो, फेरि प्रयास गर्नुहोस्।',guestNote:'लगइन छैन — पाठ यही डिभाइसमा मात्र सुरक्षित।',intro:'नयाँ: 🎓 मेरा पाठहरू — सारांश, कार्ड र क्विज स्वतः',introBtn:'प्रयास गर्नुहोस्',hint:'💡 «मेरा पाठहरू» हेर्नुहोस्: लेक्चरबाट सारांश, कार्ड र क्विज',next:'अर्को',finish:'सकियो'},
id:{title:'Pelajaranku',oldEdu:'🎬 Pembuat video & slide edukasi',upload:'Unggah kuliah baru',orPaste:'atau tempel teks',analyze:'Analisis kuliah',analyzing:'⏳ Menganalisis kuliah…',mySubjects:'📚 Mata pelajaranku',empty:'Belum ada pelajaran — unggah kuliah pertamamu!',summaryTab:'📄 Ringkasan',cardsTab:'🎴 Kartu',quizTab:'✍️ Kuis',know:'Sudah paham ✅',review:'Ulangi 🔄',tapFlip:'Ketuk kartu untuk membalik',retry:'Ulangi kuis',yourScore:'Skormu',great:'Luar biasa! Kamu siap ujian 🌟',good:'Bagus sekali! Tinjau kesalahanmu 💪',keepGoing:'Awal yang baik — baca ringkasan lalu coba lagi 📖',del:'Hapus',confirmDel:'Hapus pelajaran ini?',err:'Terjadi kesalahan, coba lagi.',guestNote:'Belum masuk — pelajaran disimpan di perangkat ini saja.',intro:'Baru: 🎓 Pelajaranku — ringkasan, kartu, dan kuis otomatis',introBtn:'Coba sekarang',hint:'💡 Coba "Pelajaranku": unggah kuliah, dapatkan ringkasan, kartu & kuis',next:'Berikutnya',finish:'Selesai'},
fil:{title:'Aking Aralin',oldEdu:'🎬 Gumagawa ng pang-edukasyong video at slide',upload:'Mag-upload ng bagong lektura',orPaste:'o mag-paste ng teksto',analyze:'Suriin ang lektura',analyzing:'⏳ Sinusuri ang lektura…',mySubjects:'📚 Aking mga asignatura',empty:'Wala pang aralin — i-upload ang unang lektura!',summaryTab:'📄 Buod',cardsTab:'🎴 Cards',quizTab:'✍️ Pagsusulit',know:'Alam ko ✅',review:'Ulitin 🔄',tapFlip:'I-tap ang card para baligtarin',retry:'Ulitin ang pagsusulit',yourScore:'Iskor mo',great:'Mahusay! Handa ka na 🌟',good:'Napakahusay! Balikan ang mga mali 💪',keepGoing:'Magandang simula — basahin ang buod at subukan muli 📖',del:'Burahin',confirmDel:'Burahin ang araling ito?',err:'May naganap na error, subukan muli.',guestNote:'Hindi naka-login — dito lang sa device naka-save.',intro:'Bago: 🎓 Aking Aralin — buod, cards at pagsusulit nang awtomatiko',introBtn:'Subukan',hint:'💡 Subukan ang "Aking Aralin": buod, cards at quiz mula sa lektura',next:'Susunod',finish:'Tapos'},
tr:{title:'Derslerim',oldEdu:'🎬 Eğitim videosu ve slayt oluşturucu',upload:'Yeni ders yükle',orPaste:'veya metin yapıştır',analyze:'Dersi analiz et',analyzing:'⏳ Ders analiz ediliyor…',mySubjects:'📚 Derslerim',empty:'Henüz ders yok — ilk dersini yükle!',summaryTab:'📄 Özet',cardsTab:'🎴 Kartlar',quizTab:'✍️ Sınav',know:'Biliyorum ✅',review:'Tekrar 🔄',tapFlip:'Çevirmek için karta dokun',retry:'Sınavı tekrarla',yourScore:'Puanın',great:'Mükemmel! Sınava hazırsın 🌟',good:'Çok iyi! Hatalarını gözden geçir 💪',keepGoing:'İyi başlangıç — özeti oku ve tekrar dene 📖',del:'Sil',confirmDel:'Bu ders silinsin mi?',err:'Bir hata oluştu, tekrar dene.',guestNote:'Giriş yapılmadı — dersler yalnızca bu cihazda saklanır.',intro:'Yeni: 🎓 Derslerim — otomatik özet, kart ve sınav',introBtn:'Şimdi dene',hint:'💡 "Derslerim"i dene: dersinden özet, kart ve sınav',next:'İleri',finish:'Bitir'},
zh:{title:'我的课程',oldEdu:'🎬 教学视频与幻灯片制作',upload:'上传新讲义',orPaste:'或粘贴文本',analyze:'分析讲义',analyzing:'⏳ 正在分析讲义…',mySubjects:'📚 我的科目',empty:'还没有课程——上传第一份讲义吧！',summaryTab:'📄 摘要',cardsTab:'🎴 卡片',quizTab:'✍️ 测验',know:'我会了 ✅',review:'再复习 🔄',tapFlip:'点击卡片翻面',retry:'重新测验',yourScore:'你的得分',great:'太棒了！你已准备好考试 🌟',good:'很好！复习一下错题 💪',keepGoing:'不错的开始——先看摘要再试一次 📖',del:'删除',confirmDel:'确定删除该课程？',err:'出错了，请重试。',guestNote:'未登录——课程仅保存在本设备。',intro:'新功能：🎓 我的课程——自动生成摘要、卡片和测验',introBtn:'立即体验',hint:'💡 试试「我的课程」：上传讲义自动生成摘要、卡片和测验',next:'下一题',finish:'完成'},
ru:{title:'Мои уроки',oldEdu:'🎬 Создание учебных видео и слайдов',upload:'Загрузить новую лекцию',orPaste:'или вставьте текст',analyze:'Анализировать лекцию',analyzing:'⏳ Анализируем лекцию…',mySubjects:'📚 Мои предметы',empty:'Пока нет уроков — загрузите первую лекцию!',summaryTab:'📄 Конспект',cardsTab:'🎴 Карточки',quizTab:'✍️ Тест',know:'Знаю ✅',review:'Повторить 🔄',tapFlip:'Нажмите на карточку, чтобы перевернуть',retry:'Пройти тест снова',yourScore:'Ваш результат',great:'Отлично! Вы готовы к экзамену 🌟',good:'Очень хорошо! Повторите ошибки 💪',keepGoing:'Хорошее начало — перечитайте конспект и попробуйте снова 📖',del:'Удалить',confirmDel:'Удалить этот урок?',err:'Произошла ошибка, попробуйте снова.',guestNote:'Вы не вошли — уроки хранятся только на этом устройстве.',intro:'Новое: 🎓 Мои уроки — конспект, карточки и тест автоматически',introBtn:'Попробовать',hint:'💡 Попробуйте «Мои уроки»: конспект, карточки и тест из лекции',next:'Далее',finish:'Готово'},
es:{title:'Mis lecciones',oldEdu:'🎬 Creador de vídeos y diapositivas educativos',upload:'Subir una nueva clase',orPaste:'o pega el texto',analyze:'Analizar la clase',analyzing:'⏳ Analizando la clase…',mySubjects:'📚 Mis materias',empty:'Aún no hay lecciones — ¡sube tu primera clase!',summaryTab:'📄 Resumen',cardsTab:'🎴 Tarjetas',quizTab:'✍️ Examen',know:'Lo sé ✅',review:'Repasar 🔄',tapFlip:'Toca la tarjeta para girarla',retry:'Repetir examen',yourScore:'Tu puntuación',great:'¡Excelente! Estás listo 🌟',good:'¡Muy bien! Repasa tus errores 💪',keepGoing:'Buen comienzo — repasa el resumen e inténtalo de nuevo 📖',del:'Eliminar',confirmDel:'¿Eliminar esta lección?',err:'Ocurrió un error, inténtalo de nuevo.',guestNote:'Sin iniciar sesión — las lecciones se guardan solo en este dispositivo.',intro:'Nuevo: 🎓 Mis lecciones — resumen, tarjetas y examen automáticos',introBtn:'Pruébalo',hint:'💡 Prueba «Mis lecciones»: resumen, tarjetas y examen de tu clase',next:'Siguiente',finish:'Terminar'},
ml:{title:'എന്റെ പാഠങ്ങൾ',oldEdu:'🎬 വിദ്യാഭ്യാസ വീഡിയോ, സ്ലൈഡ് നിർമ്മാതാവ്',upload:'പുതിയ ലക്ചർ അപ്‌ലോഡ് ചെയ്യുക',orPaste:'അല്ലെങ്കിൽ ടെക്സ്റ്റ് ഒട്ടിക്കുക',analyze:'ലക്ചർ വിശകലനം ചെയ്യുക',analyzing:'⏳ ലക്ചർ വിശകലനം ചെയ്യുന്നു…',mySubjects:'📚 എന്റെ വിഷയങ്ങൾ',empty:'ഇതുവരെ പാഠങ്ങളില്ല — ആദ്യ ലക്ചർ അപ്‌ലോഡ് ചെയ്യൂ!',summaryTab:'📄 സംഗ്രഹം',cardsTab:'🎴 കാർഡുകൾ',quizTab:'✍️ ക്വിസ്',know:'അറിയാം ✅',review:'വീണ്ടും 🔄',tapFlip:'മറിക്കാൻ കാർഡിൽ ടാപ്പ് ചെയ്യുക',retry:'ക്വിസ് വീണ്ടും',yourScore:'നിങ്ങളുടെ സ്കോർ',great:'മികച്ചത്! നിങ്ങൾ തയ്യാർ 🌟',good:'വളരെ നല്ലത്! തെറ്റുകൾ അവലോകനം ചെയ്യുക 💪',keepGoing:'നല്ല തുടക്കം — സംഗ്രഹം വായിച്ച് വീണ്ടും ശ്രമിക്കൂ 📖',del:'ഇല്ലാതാക്കുക',confirmDel:'ഈ പാഠം ഇല്ലാതാക്കണോ?',err:'പിശക് സംഭവിച്ചു, വീണ്ടും ശ്രമിക്കുക.',guestNote:'ലോഗിൻ ചെയ്തിട്ടില്ല — പാഠങ്ങൾ ഈ ഉപകരണത്തിൽ മാത്രം.',intro:'പുതിയത്: 🎓 എന്റെ പാഠങ്ങൾ — സംഗ്രഹം, കാർഡുകൾ, ക്വിസ്',introBtn:'ഇപ്പോൾ ശ്രമിക്കൂ',hint:'💡 «എന്റെ പാഠങ്ങൾ» ശ്രമിക്കൂ: ലക്ചറിൽ നിന്ന് സംഗ്രഹവും കാർഡുകളും ക്വിസും',next:'അടുത്തത്',finish:'പൂർത്തിയാക്കുക'}
};
/* v-curr-i18n: نموذج «درس من المنهج» بالـ12 لغة الإضافية */
(function(){ var EX={
fr:{currIntro:'Choisissez votre programme et les détails de la leçon — explication complète + cartes + quiz.',currCountry:'Pays / programme',currCountryPh:'ex. : Émirats',currStage:'Étape',currGrade:'Classe / année',currGradePh:'ex. : 9e ou 2e année',currSubject:'Matière',currSubjectPh:'ex. : Maths, Physique…',currLesson:'Nom de la leçon',currLessonPh:'ex. : Équations du second degré',currGo:'✨ Générer ma leçon',currErr:'Indiquez au moins la matière et la leçon.',currStPrimary:'Primaire',currStMiddle:'Collège',currStHigh:'Lycée',currStUni:'Université',currStCollege:'Institut'},
es:{currIntro:'Elige tu plan de estudios y los detalles — explicación completa + tarjetas + quiz.',currCountry:'País / plan de estudios',currCountryPh:'ej.: Emiratos',currStage:'Etapa',currGrade:'Grado / año',currGradePh:'ej.: 9.º grado',currSubject:'Materia',currSubjectPh:'ej.: Matemáticas, Física…',currLesson:'Nombre de la lección',currLessonPh:'ej.: Ecuaciones cuadráticas',currGo:'✨ Generar mi lección',currErr:'Escribe al menos la materia y la lección.',currStPrimary:'Primaria',currStMiddle:'Secundaria',currStHigh:'Bachillerato',currStUni:'Universidad',currStCollege:'Instituto'},
tr:{currIntro:'Müfredatı ve ders bilgilerini seçin — tam açıklama + kartlar + quiz.',currCountry:'Ülke / müfredat',currCountryPh:'örn. BAE',currStage:'Kademe',currGrade:'Sınıf / yıl',currGradePh:'örn. 9. sınıf',currSubject:'Ders',currSubjectPh:'örn. Matematik, Fizik…',currLesson:'Konu adı',currLessonPh:'örn. İkinci derece denklemler',currGo:'✨ Dersimi oluştur',currErr:'En az ders ve konu adını yazın.',currStPrimary:'İlkokul',currStMiddle:'Ortaokul',currStHigh:'Lise',currStUni:'Üniversite',currStCollege:'Meslek yüksekokulu'},
ru:{currIntro:'Выберите программу и данные урока — полное объяснение + карточки + тест.',currCountry:'Страна / программа',currCountryPh:'напр.: ОАЭ',currStage:'Ступень',currGrade:'Класс / курс',currGradePh:'напр.: 9 класс',currSubject:'Предмет',currSubjectPh:'напр.: математика, физика…',currLesson:'Тема урока',currLessonPh:'напр.: квадратные уравнения',currGo:'✨ Создать урок',currErr:'Укажите хотя бы предмет и тему.',currStPrimary:'Начальная школа',currStMiddle:'Средняя школа',currStHigh:'Старшая школа',currStUni:'Университет',currStCollege:'Колледж'},
zh:{currIntro:'选择课程体系和课程信息——获得完整讲解+记忆卡+测验。',currCountry:'国家 / 课程体系',currCountryPh:'例如：阿联酋',currStage:'学段',currGrade:'年级',currGradePh:'例如：九年级',currSubject:'科目',currSubjectPh:'例如：数学、物理…',currLesson:'课程名称',currLessonPh:'例如：一元二次方程',currGo:'✨ 生成课程',currErr:'请至少填写科目和课程名称。',currStPrimary:'小学',currStMiddle:'初中',currStHigh:'高中',currStUni:'大学',currStCollege:'学院'},
hi:{currIntro:'पाठ्यक्रम और पाठ विवरण चुनें — पूरा स्पष्टीकरण + कार्ड + क्विज़।',currCountry:'देश / पाठ्यक्रम',currCountryPh:'जैसे: UAE',currStage:'स्तर',currGrade:'कक्षा / वर्ष',currGradePh:'जैसे: कक्षा 9',currSubject:'विषय',currSubjectPh:'जैसे: गणित, भौतिकी…',currLesson:'पाठ का नाम',currLessonPh:'जैसे: द्विघात समीकरण',currGo:'✨ मेरा पाठ बनाएँ',currErr:'कम से कम विषय और पाठ का नाम लिखें।',currStPrimary:'प्राथमिक',currStMiddle:'माध्यमिक',currStHigh:'उच्च माध्यमिक',currStUni:'विश्वविद्यालय',currStCollege:'कॉलेज'},
ur:{currIntro:'نصاب اور سبق کی تفصیل چنیں — مکمل وضاحت + کارڈز + کوئز۔',currCountry:'ملک / نصاب',currCountryPh:'مثلاً: امارات',currStage:'مرحلہ',currGrade:'جماعت / سال',currGradePh:'مثلاً: نویں جماعت',currSubject:'مضمون',currSubjectPh:'مثلاً: ریاضی، فزکس…',currLesson:'سبق کا نام',currLessonPh:'مثلاً: دو درجی مساوات',currGo:'✨ میرا سبق بنائیں',currErr:'کم از کم مضمون اور سبق کا نام لکھیں۔',currStPrimary:'پرائمری',currStMiddle:'مڈل',currStHigh:'ہائی اسکول',currStUni:'یونیورسٹی',currStCollege:'کالج'},
bn:{currIntro:'পাঠ্যক্রম ও পাঠের তথ্য বাছুন — পূর্ণ ব্যাখ্যা + কার্ড + কুইজ।',currCountry:'দেশ / পাঠ্যক্রম',currCountryPh:'যেমন: UAE',currStage:'স্তর',currGrade:'শ্রেণি / বর্ষ',currGradePh:'যেমন: নবম শ্রেণি',currSubject:'বিষয়',currSubjectPh:'যেমন: গণিত, পদার্থবিজ্ঞান…',currLesson:'পাঠের নাম',currLessonPh:'যেমন: দ্বিঘাত সমীকরণ',currGo:'✨ আমার পাঠ তৈরি করুন',currErr:'অন্তত বিষয় ও পাঠের নাম লিখুন।',currStPrimary:'প্রাথমিক',currStMiddle:'মাধ্যমিক',currStHigh:'উচ্চ মাধ্যমিক',currStUni:'বিশ্ববিদ্যালয়',currStCollege:'কলেজ'},
ne:{currIntro:'पाठ्यक्रम र पाठ विवरण छान्नुहोस् — पूर्ण व्याख्या + कार्ड + क्विज।',currCountry:'देश / पाठ्यक्रम',currCountryPh:'जस्तै: UAE',currStage:'तह',currGrade:'कक्षा / वर्ष',currGradePh:'जस्तै: कक्षा ९',currSubject:'विषय',currSubjectPh:'जस्तै: गणित, भौतिक…',currLesson:'पाठको नाम',currLessonPh:'जस्तै: द्विघात समीकरण',currGo:'✨ मेरो पाठ बनाउनुहोस्',currErr:'कम्तीमा विषय र पाठको नाम लेख्नुहोस्।',currStPrimary:'प्राथमिक',currStMiddle:'निम्न माध्यमिक',currStHigh:'माध्यमिक',currStUni:'विश्वविद्यालय',currStCollege:'कलेज'},
id:{currIntro:'Pilih kurikulum dan detail pelajaran — penjelasan lengkap + kartu + kuis.',currCountry:'Negara / kurikulum',currCountryPh:'mis.: UEA',currStage:'Jenjang',currGrade:'Kelas / tahun',currGradePh:'mis.: kelas 9',currSubject:'Mata pelajaran',currSubjectPh:'mis.: Matematika, Fisika…',currLesson:'Nama pelajaran',currLessonPh:'mis.: Persamaan kuadrat',currGo:'✨ Buat pelajaranku',currErr:'Isi minimal mata pelajaran dan nama pelajaran.',currStPrimary:'SD',currStMiddle:'SMP',currStHigh:'SMA',currStUni:'Universitas',currStCollege:'Politeknik'},
fil:{currIntro:'Piliin ang kurikulum at detalye ng aralin — buong paliwanag + cards + quiz.',currCountry:'Bansa / kurikulum',currCountryPh:'hal.: UAE',currStage:'Antas',currGrade:'Grade / taon',currGradePh:'hal.: Grade 9',currSubject:'Asignatura',currSubjectPh:'hal.: Math, Physics…',currLesson:'Pangalan ng aralin',currLessonPh:'hal.: Quadratic equations',currGo:'✨ Gawin ang aralin ko',currErr:'Ilagay man lang ang asignatura at aralin.',currStPrimary:'Elementarya',currStMiddle:'Junior High',currStHigh:'Senior High',currStUni:'Unibersidad',currStCollege:'Kolehiyo'},
ml:{currIntro:'പാഠ്യപദ്ധതിയും പാഠ വിവരങ്ങളും തിരഞ്ഞെടുക്കൂ — പൂർണ്ണ വിശദീകരണം + കാർഡുകൾ + ക്വിസ്.',currCountry:'രാജ്യം / പാഠ്യപദ്ധതി',currCountryPh:'ഉദാ: UAE',currStage:'ഘട്ടം',currGrade:'ക്ലാസ് / വർഷം',currGradePh:'ഉദാ: ക്ലാസ് 9',currSubject:'വിഷയം',currSubjectPh:'ഉദാ: ഗണിതം, ഭൗതികം…',currLesson:'പാഠത്തിന്റെ പേര്',currLessonPh:'ഉദാ: ദ്വിമാന സമവാക്യങ്ങൾ',currGo:'✨ എന്റെ പാഠം സൃഷ്ടിക്കൂ',currErr:'കുറഞ്ഞത് വിഷയവും പാഠത്തിന്റെ പേരും എഴുതൂ.',currStPrimary:'പ്രൈമറി',currStMiddle:'മിഡിൽ',currStHigh:'ഹൈസ്കൂൾ',currStUni:'യൂണിവേഴ്സിറ്റി',currStCollege:'കോളേജ്'}
}; for(var k in EX){ if(I18N[k]) for(var kk in EX[k]) I18N[k][kk]=EX[k][kk]; } })();

/* v648-i18n-edu: ٨ مفاتيح كانت تسقط على الإنجليزيّة في ١٢ لغة */
(function(){ var EX2={
"fr":{"uploadSub":"PDF, images ou DOCX","pastePh":"Collez le texte du cours ici…","lessonsWord":"leçon(s)","labTab":"🧪 Labo interactif","docxFail":"Impossible de lire le fichier DOCX — enregistrez-le en PDF.","tooBig":"Fichier trop volumineux (limite ≈ 10 Mo).","cardsDone":"Vous avez terminé toutes les cartes ! 🎉","streakWord":"jour(s)"},
"hi":{"uploadSub":"PDF, इमेज या DOCX","pastePh":"लेक्चर का टेक्स्ट यहाँ पेस्ट करें…","lessonsWord":"पाठ","labTab":"🧪 लाइव लैब","docxFail":"DOCX फ़ाइल नहीं पढ़ी जा सकी — इसे PDF में सहेजकर आज़माएँ।","tooBig":"फ़ाइल बहुत बड़ी है (सीमा लगभग 10 MB)।","cardsDone":"आपने सभी कार्ड पूरे कर लिए! 🎉","streakWord":"दिन"},
"ur":{"uploadSub":"PDF، تصاویر یا DOCX","pastePh":"لیکچر کا متن یہاں پیسٹ کریں…","lessonsWord":"سبق","labTab":"🧪 لائیو لیب","docxFail":"DOCX فائل پڑھی نہیں جا سکی — اسے PDF میں محفوظ کر کے آزمائیں۔","tooBig":"فائل بہت بڑی ہے (حد تقریباً 10 MB)۔","cardsDone":"آپ نے تمام کارڈز مکمل کر لیے! 🎉","streakWord":"دن"},
"bn":{"uploadSub":"PDF, ছবি বা DOCX","pastePh":"লেকচারের লেখা এখানে পেস্ট করুন…","lessonsWord":"পাঠ","labTab":"🧪 লাইভ ল্যাব","docxFail":"DOCX ফাইল পড়া যায়নি — PDF হিসেবে সেভ করে দেখুন।","tooBig":"ফাইল খুব বড় (সীমা প্রায় ১০ MB)।","cardsDone":"আপনি সব কার্ড শেষ করেছেন! 🎉","streakWord":"দিন"},
"ne":{"uploadSub":"PDF, तस्बिर वा DOCX","pastePh":"लेक्चरको पाठ यहाँ टाँस्नुहोस्…","lessonsWord":"पाठ","labTab":"🧪 लाइभ ल्याब","docxFail":"DOCX फाइल पढ्न सकिएन — PDF मा सुरक्षित गरेर हेर्नुहोस्।","tooBig":"फाइल धेरै ठूलो छ (सीमा करिब 10 MB)।","cardsDone":"तपाईंले सबै कार्ड सक्नुभयो! 🎉","streakWord":"दिन"},
"id":{"uploadSub":"PDF, gambar, atau DOCX","pastePh":"Tempel teks kuliah di sini…","lessonsWord":"pelajaran","labTab":"🧪 Lab Langsung","docxFail":"Tidak bisa membaca file DOCX — simpan sebagai PDF lalu coba lagi.","tooBig":"File terlalu besar (batas sekitar 10 MB).","cardsDone":"Kamu menyelesaikan semua kartu! 🎉","streakWord":"hari"},
"fil":{"uploadSub":"PDF, mga larawan o DOCX","pastePh":"I-paste dito ang teksto ng lektura…","lessonsWord":"aralin","labTab":"🧪 Live Lab","docxFail":"Hindi mabasa ang DOCX — i-save ito bilang PDF at subukan muli.","tooBig":"Masyadong malaki ang file (limitasyon ay mga 10 MB).","cardsDone":"Natapos mo na ang lahat ng cards! 🎉","streakWord":"araw"},
"tr":{"uploadSub":"PDF, görsel veya DOCX","pastePh":"Ders metnini buraya yapıştırın…","lessonsWord":"ders","labTab":"🧪 Canlı Laboratuvar","docxFail":"DOCX dosyası okunamadı — PDF olarak kaydedip deneyin.","tooBig":"Dosya çok büyük (sınır yaklaşık 10 MB).","cardsDone":"Tüm kartları bitirdin! 🎉","streakWord":"gün"},
"zh":{"uploadSub":"PDF、图片或 DOCX","pastePh":"在此粘贴讲义文本…","lessonsWord":"课","labTab":"🧪 互动实验","docxFail":"无法读取 DOCX 文件——请另存为 PDF 后再试。","tooBig":"文件太大（上限约 10 MB）。","cardsDone":"你已完成所有卡片！🎉","streakWord":"天"},
"ru":{"uploadSub":"PDF, изображения или DOCX","pastePh":"Вставьте текст лекции сюда…","lessonsWord":"урок(ов)","labTab":"🧪 Живая лаборатория","docxFail":"Не удалось прочитать файл DOCX — сохраните его как PDF.","tooBig":"Файл слишком большой (лимит около 10 МБ).","cardsDone":"Вы прошли все карточки! 🎉","streakWord":"дн."},
"es":{"uploadSub":"PDF, imágenes o DOCX","pastePh":"Pega aquí el texto de la clase…","lessonsWord":"lección(es)","labTab":"🧪 Laboratorio en vivo","docxFail":"No se pudo leer el archivo DOCX — guárdalo como PDF.","tooBig":"Archivo demasiado grande (límite ≈ 10 MB).","cardsDone":"¡Terminaste todas las tarjetas! 🎉","streakWord":"día(s)"},
"ml":{"uploadSub":"PDF, ചിത്രങ്ങൾ അല്ലെങ്കിൽ DOCX","pastePh":"ലക്ചർ ടെക്സ്റ്റ് ഇവിടെ ഒട്ടിക്കുക…","lessonsWord":"പാഠം","labTab":"🧪 ലൈവ് ലാബ്","docxFail":"DOCX ഫയൽ വായിക്കാനായില്ല — PDF ആയി സേവ് ചെയ്ത് ശ്രമിക്കുക.","tooBig":"ഫയൽ വളരെ വലുതാണ് (പരിധി ഏകദേശം 10 MB).","cardsDone":"എല്ലാ കാർഡുകളും പൂർത്തിയാക്കി! 🎉","streakWord":"ദിവസം"}
}; for(var k in EX2){ if(I18N[k]) for(var kk in EX2[k]) I18N[k][kk]=EX2[k][kk]; } })();
/* v-edu-upform (تصميم المالك ١٦ أكتوبر لنموذج «ارفع محاضرة جديدة»): نصوص النموذج وقائمة «محاضراتك المرفوعة» بالـ14 لغة */
(function(){ var EX3={
"ar":{"upName": "اسم المحاضرة:", "upNamePh": "مثلاً: \"مقدمة في الجبر\"", "upSubject": "الموضوع:", "upSubjectPh": "مثلاً: \"رياضيات\"", "upTerm": "الفصل الدراسي:", "upTerm1": "الفصل الأول", "upTerm2": "الفصل الثاني", "upTerm3": "الفصل الثالث", "upTermS": "الفصل الصيفي", "upFile": "الملف:", "upDrop": "اسحب ملف المحاضرة هنا أو", "upPick": "اختر ملف", "upDesc": "الوصف (اختياري):", "upDescPh": "أضف تفاصيل إضافية عن المحاضرة...", "upSave": "حفظ ورفع", "upNeed": "أكمل اسم المحاضرة والموضوع والفصل الدراسي، واختر ملف المحاضرة.", "upBadType": "نوع الملف غير مدعوم — ارفع PDF أو DOCX أو ZIP أو صورًا.", "myUploads": "محاضراتك المرفوعة:", "upOn": "رُفعت في"},
"en":{"upName": "Lecture name:", "upNamePh": "e.g. \"Introduction to Algebra\"", "upSubject": "Subject:", "upSubjectPh": "e.g. \"Mathematics\"", "upTerm": "Semester:", "upTerm1": "First semester", "upTerm2": "Second semester", "upTerm3": "Third semester", "upTermS": "Summer semester", "upFile": "File:", "upDrop": "Drag the lecture file here or", "upPick": "Choose file", "upDesc": "Description (optional):", "upDescPh": "Add extra details about the lecture...", "upSave": "Save & upload", "upNeed": "Fill in the lecture name, subject and semester, and choose the lecture file.", "upBadType": "Unsupported file type — upload a PDF, DOCX, ZIP or images.", "myUploads": "Your uploaded lectures:", "upOn": "Uploaded on"},
"fr":{"upName": "Nom du cours :", "upNamePh": "ex. : « Introduction à l’algèbre »", "upSubject": "Matière :", "upSubjectPh": "ex. : « Mathématiques »", "upTerm": "Semestre :", "upTerm1": "Premier semestre", "upTerm2": "Deuxième semestre", "upTerm3": "Troisième semestre", "upTermS": "Semestre d’été", "upFile": "Fichier :", "upDrop": "Glissez le fichier du cours ici ou", "upPick": "Choisir un fichier", "upDesc": "Description (facultatif) :", "upDescPh": "Ajoutez des détails sur le cours…", "upSave": "Enregistrer et téléverser", "upNeed": "Indiquez le nom du cours, la matière et le semestre, et choisissez le fichier.", "upBadType": "Type de fichier non pris en charge — envoyez un PDF, DOCX, ZIP ou des images.", "myUploads": "Vos cours téléversés :", "upOn": "Téléversé le"},
"es":{"upName": "Nombre de la clase:", "upNamePh": "p. ej.: «Introducción al álgebra»", "upSubject": "Materia:", "upSubjectPh": "p. ej.: «Matemáticas»", "upTerm": "Semestre:", "upTerm1": "Primer semestre", "upTerm2": "Segundo semestre", "upTerm3": "Tercer semestre", "upTermS": "Semestre de verano", "upFile": "Archivo:", "upDrop": "Arrastra aquí el archivo de la clase o", "upPick": "Elegir archivo", "upDesc": "Descripción (opcional):", "upDescPh": "Añade más detalles sobre la clase…", "upSave": "Guardar y subir", "upNeed": "Completa el nombre de la clase, la materia y el semestre, y elige el archivo.", "upBadType": "Tipo de archivo no compatible: sube un PDF, DOCX, ZIP o imágenes.", "myUploads": "Tus clases subidas:", "upOn": "Subida el"},
"tr":{"upName": "Ders adı:", "upNamePh": "örn. \"Cebire Giriş\"", "upSubject": "Konu:", "upSubjectPh": "örn. \"Matematik\"", "upTerm": "Dönem:", "upTerm1": "Birinci dönem", "upTerm2": "İkinci dönem", "upTerm3": "Üçüncü dönem", "upTermS": "Yaz dönemi", "upFile": "Dosya:", "upDrop": "Ders dosyasını buraya sürükleyin veya", "upPick": "Dosya seç", "upDesc": "Açıklama (isteğe bağlı):", "upDescPh": "Ders hakkında ek ayrıntılar ekleyin…", "upSave": "Kaydet ve yükle", "upNeed": "Ders adını, konuyu ve dönemi doldurun, ders dosyasını seçin.", "upBadType": "Desteklenmeyen dosya türü — PDF, DOCX, ZIP veya görsel yükleyin.", "myUploads": "Yüklediğiniz dersler:", "upOn": "Yüklenme tarihi"},
"ru":{"upName": "Название лекции:", "upNamePh": "напр.: «Введение в алгебру»", "upSubject": "Предмет:", "upSubjectPh": "напр.: «Математика»", "upTerm": "Семестр:", "upTerm1": "Первый семестр", "upTerm2": "Второй семестр", "upTerm3": "Третий семестр", "upTermS": "Летний семестр", "upFile": "Файл:", "upDrop": "Перетащите файл лекции сюда или", "upPick": "Выбрать файл", "upDesc": "Описание (необязательно):", "upDescPh": "Добавьте подробности о лекции…", "upSave": "Сохранить и загрузить", "upNeed": "Укажите название лекции, предмет и семестр и выберите файл.", "upBadType": "Неподдерживаемый тип файла — загрузите PDF, DOCX, ZIP или изображения.", "myUploads": "Ваши загруженные лекции:", "upOn": "Загружено"},
"zh":{"upName": "讲义名称：", "upNamePh": "例如：“代数入门”", "upSubject": "科目：", "upSubjectPh": "例如：“数学”", "upTerm": "学期：", "upTerm1": "第一学期", "upTerm2": "第二学期", "upTerm3": "第三学期", "upTermS": "暑期学期", "upFile": "文件：", "upDrop": "将讲义文件拖到这里，或", "upPick": "选择文件", "upDesc": "描述（可选）：", "upDescPh": "添加有关讲义的更多细节…", "upSave": "保存并上传", "upNeed": "请填写讲义名称、科目和学期，并选择讲义文件。", "upBadType": "不支持的文件类型——请上传 PDF、DOCX、ZIP 或图片。", "myUploads": "你上传的讲义：", "upOn": "上传于"},
"hi":{"upName": "लेक्चर का नाम:", "upNamePh": "जैसे: \"बीजगणित का परिचय\"", "upSubject": "विषय:", "upSubjectPh": "जैसे: \"गणित\"", "upTerm": "सेमेस्टर:", "upTerm1": "पहला सेमेस्टर", "upTerm2": "दूसरा सेमेस्टर", "upTerm3": "तीसरा सेमेस्टर", "upTermS": "ग्रीष्म सेमेस्टर", "upFile": "फ़ाइल:", "upDrop": "लेक्चर फ़ाइल यहाँ खींचें या", "upPick": "फ़ाइल चुनें", "upDesc": "विवरण (वैकल्पिक):", "upDescPh": "लेक्चर के बारे में अतिरिक्त जानकारी जोड़ें…", "upSave": "सहेजें और अपलोड करें", "upNeed": "लेक्चर का नाम, विषय और सेमेस्टर भरें और लेक्चर फ़ाइल चुनें।", "upBadType": "असमर्थित फ़ाइल प्रकार — PDF, DOCX, ZIP या इमेज अपलोड करें।", "myUploads": "आपके अपलोड किए गए लेक्चर:", "upOn": "अपलोड किया गया"},
"ur":{"upName": "لیکچر کا نام:", "upNamePh": "مثلاً: \"الجبرا کا تعارف\"", "upSubject": "مضمون:", "upSubjectPh": "مثلاً: \"ریاضی\"", "upTerm": "سمسٹر:", "upTerm1": "پہلا سمسٹر", "upTerm2": "دوسرا سمسٹر", "upTerm3": "تیسرا سمسٹر", "upTermS": "سمر سمسٹر", "upFile": "فائل:", "upDrop": "لیکچر فائل یہاں گھسیٹیں یا", "upPick": "فائل منتخب کریں", "upDesc": "تفصیل (اختیاری):", "upDescPh": "لیکچر کے بارے میں مزید تفصیلات شامل کریں…", "upSave": "محفوظ کریں اور اپ لوڈ کریں", "upNeed": "لیکچر کا نام، مضمون اور سمسٹر لکھیں اور لیکچر فائل منتخب کریں۔", "upBadType": "غیر معاون فائل — PDF، DOCX، ZIP یا تصاویر اپ لوڈ کریں۔", "myUploads": "آپ کے اپ لوڈ کردہ لیکچر:", "upOn": "اپ لوڈ کی تاریخ"},
"bn":{"upName": "লেকচারের নাম:", "upNamePh": "যেমন: \"বীজগণিতের পরিচিতি\"", "upSubject": "বিষয়:", "upSubjectPh": "যেমন: \"গণিত\"", "upTerm": "সেমিস্টার:", "upTerm1": "প্রথম সেমিস্টার", "upTerm2": "দ্বিতীয় সেমিস্টার", "upTerm3": "তৃতীয় সেমিস্টার", "upTermS": "গ্রীষ্মকালীন সেমিস্টার", "upFile": "ফাইল:", "upDrop": "লেকচার ফাইল এখানে টেনে আনুন বা", "upPick": "ফাইল বাছুন", "upDesc": "বিবরণ (ঐচ্ছিক):", "upDescPh": "লেকচার সম্পর্কে আরও তথ্য যোগ করুন…", "upSave": "সংরক্ষণ ও আপলোড", "upNeed": "লেকচারের নাম, বিষয় ও সেমিস্টার লিখুন এবং লেকচার ফাইল বাছুন।", "upBadType": "অসমর্থিত ফাইল — PDF, DOCX, ZIP বা ছবি আপলোড করুন।", "myUploads": "আপনার আপলোড করা লেকচার:", "upOn": "আপলোড হয়েছে"},
"ne":{"upName": "लेक्चरको नाम:", "upNamePh": "जस्तै: \"बीजगणितको परिचय\"", "upSubject": "विषय:", "upSubjectPh": "जस्तै: \"गणित\"", "upTerm": "सेमेस्टर:", "upTerm1": "पहिलो सेमेस्टर", "upTerm2": "दोस्रो सेमेस्टर", "upTerm3": "तेस्रो सेमेस्टर", "upTermS": "ग्रीष्म सेमेस्टर", "upFile": "फाइल:", "upDrop": "लेक्चर फाइल यहाँ तान्नुहोस् वा", "upPick": "फाइल छान्नुहोस्", "upDesc": "विवरण (ऐच्छिक):", "upDescPh": "लेक्चरबारे थप विवरण थप्नुहोस्…", "upSave": "सुरक्षित गरी अपलोड गर्नुहोस्", "upNeed": "लेक्चरको नाम, विषय र सेमेस्टर भर्नुहोस् र लेक्चर फाइल छान्नुहोस्।", "upBadType": "असमर्थित फाइल — PDF, DOCX, ZIP वा तस्बिर अपलोड गर्नुहोस्।", "myUploads": "तपाईंले अपलोड गरेका लेक्चर:", "upOn": "अपलोड मिति"},
"id":{"upName": "Nama kuliah:", "upNamePh": "mis. \"Pengantar Aljabar\"", "upSubject": "Mata pelajaran:", "upSubjectPh": "mis. \"Matematika\"", "upTerm": "Semester:", "upTerm1": "Semester pertama", "upTerm2": "Semester kedua", "upTerm3": "Semester ketiga", "upTermS": "Semester pendek", "upFile": "Berkas:", "upDrop": "Seret berkas kuliah ke sini atau", "upPick": "Pilih berkas", "upDesc": "Deskripsi (opsional):", "upDescPh": "Tambahkan detail lain tentang kuliah…", "upSave": "Simpan & unggah", "upNeed": "Isi nama kuliah, mata pelajaran, dan semester, lalu pilih berkas kuliah.", "upBadType": "Jenis berkas tidak didukung — unggah PDF, DOCX, ZIP, atau gambar.", "myUploads": "Kuliah yang kamu unggah:", "upOn": "Diunggah"},
"fil":{"upName": "Pangalan ng lektura:", "upNamePh": "hal. \"Panimula sa Algebra\"", "upSubject": "Paksa:", "upSubjectPh": "hal. \"Matematika\"", "upTerm": "Semestre:", "upTerm1": "Unang semestre", "upTerm2": "Ikalawang semestre", "upTerm3": "Ikatlong semestre", "upTermS": "Summer semestre", "upFile": "File:", "upDrop": "I-drag dito ang file ng lektura o", "upPick": "Pumili ng file", "upDesc": "Paglalarawan (opsyonal):", "upDescPh": "Magdagdag ng iba pang detalye tungkol sa lektura…", "upSave": "I-save at i-upload", "upNeed": "Punan ang pangalan ng lektura, paksa at semestre, at pumili ng file.", "upBadType": "Hindi suportadong file — mag-upload ng PDF, DOCX, ZIP o mga larawan.", "myUploads": "Mga na-upload mong lektura:", "upOn": "Na-upload noong"},
"ml":{"upName": "ലക്ചറിന്റെ പേര്:", "upNamePh": "ഉദാ: \"ബീജഗണിതത്തിന് ഒരു ആമുഖം\"", "upSubject": "വിഷയം:", "upSubjectPh": "ഉദാ: \"ഗണിതം\"", "upTerm": "സെമസ്റ്റർ:", "upTerm1": "ഒന്നാം സെമസ്റ്റർ", "upTerm2": "രണ്ടാം സെമസ്റ്റർ", "upTerm3": "മൂന്നാം സെമസ്റ്റർ", "upTermS": "വേനൽ സെമസ്റ്റർ", "upFile": "ഫയൽ:", "upDrop": "ലക്ചർ ഫയൽ ഇവിടെ വലിച്ചിടുക അല്ലെങ്കിൽ", "upPick": "ഫയൽ തിരഞ്ഞെടുക്കുക", "upDesc": "വിവരണം (ഐച്ഛികം):", "upDescPh": "ലക്ചറിനെക്കുറിച്ച് കൂടുതൽ വിവരങ്ങൾ ചേർക്കുക…", "upSave": "സേവ് ചെയ്ത് അപ്‌ലോഡ് ചെയ്യുക", "upNeed": "ലക്ചറിന്റെ പേര്, വിഷയം, സെമസ്റ്റർ എന്നിവ നൽകി ഫയൽ തിരഞ്ഞെടുക്കുക.", "upBadType": "പിന്തുണയില്ലാത്ത ഫയൽ — PDF, DOCX, ZIP അല്ലെങ്കിൽ ചിത്രങ്ങൾ അപ്‌ലോഡ് ചെയ്യുക.", "myUploads": "നിങ്ങൾ അപ്‌ലോഡ് ചെയ്ത ലക്ചറുകൾ:", "upOn": "അപ്‌ലോഡ് ചെയ്തത്"}
}; for(var k in EX3){ if(I18N[k]) for(var kk in EX3[k]) I18N[k][kk]=EX3[k][kk]; } })();
function T(k){ var L=appLang(); var d=I18N[L]||I18N.en; return d[k]||I18N.en[k]||I18N.ar[k]||k; }
function isRTL(){ return RTL_LANGS.indexOf(appLang())>=0; }
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
/* v-tools-i18n: كل أداة بلغة مستخدمها — عربي/أردو ← عربي، وغيرهما ← إنجليزي */
/* v648-i18n-edu: جدول ترجمة نصوص eduL للغات غير العربيّة — بلا مساس بمواضع الاستدعاء */
var EDU_X={
"fr":{"درس من المنهج — اختر البلد والصف والمادة":"Leçon du programme — choisissez pays, classe et matière","لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.":"Les questions ne sont pas arrivées — générez-les depuis le résumé en une minute environ.","✨ ولّد الأسئلة الآن":"✨ Générer les questions","⏳ نولّد البطاقات والاختبار…":"⏳ Génération des cartes et du quiz…","تعذر التوليد — أعد المحاولة.":"Échec de la génération — réessayez.","العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل":"Manipulez le concept vous-même — tout est interactif","🔄 توليد تجربة جديدة":"🔄 Nouvelle expérience","🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار":"🧪 Nous construisons votre labo interactif… une à deux minutes","وصلت تجربة فارغة — أعد المحاولة.":"Expérience vide reçue — réessayez.","✨ ابنِ تجربتي الحية":"✨ Créer mon labo interactif","لغة امتحاني":"Langue de mon examen","الشرح بلغتك، والمصطلحات بلغة الامتحان.":"L'explication reste dans votre langue ; les termes suivent l'examen.","عام":"Général","حسنًا":"OK","لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.":"Aucun texte lisible dans l'archive. Téléversez un PDF ou des images du cours.","الأرشيف فارغ من النصوص.":"L'archive ne contient aucun texte.","تعذّر فتح الأرشيف.":"Impossible d'ouvrir l'archive.","تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.":"Impossible de charger l'outil de décompression. Vérifiez votre connexion."},
"hi":{"درس من المنهج — اختر البلد والصف والمادة":"पाठ्यक्रम से पाठ — देश, कक्षा और विषय चुनें","لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.":"इस पाठ के प्रश्न नहीं आए — सारांश से अभी बनाएँ, लगभग एक मिनट लगेगा।","✨ ولّد الأسئلة الآن":"✨ अभी प्रश्न बनाएँ","⏳ نولّد البطاقات والاختبار…":"⏳ कार्ड और क्विज़ बन रहे हैं…","تعذر التوليد — أعد المحاولة.":"बनाने में विफल — फिर कोशिश करें।","العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل":"अवधारणा से खुद खेलें — अंदर सब कुछ चलता है","🔄 توليد تجربة جديدة":"🔄 नया प्रयोग बनाएँ","🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار":"🧪 आपकी लाइव लैब बन रही है… एक से दो मिनट लगेंगे","وصلت تجربة فارغة — أعد المحاولة.":"खाली प्रयोग मिला — फिर कोशिश करें।","✨ ابنِ تجربتي الحية":"✨ मेरी लाइव लैब बनाएँ","لغة امتحاني":"मेरी परीक्षा की भाषा","الشرح بلغتك، والمصطلحات بلغة الامتحان.":"व्याख्या आपकी भाषा में, शब्दावली परीक्षा की भाषा में।","عام":"सामान्य","حسنًا":"ठीक है","لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.":"आर्काइव में पढ़ने योग्य टेक्स्ट नहीं मिला। लेक्चर की PDF या इमेज अपलोड करें।","الأرشيف فارغ من النصوص.":"आर्काइव में कोई टेक्स्ट नहीं है।","تعذّر فتح الأرشيف.":"आर्काइव नहीं खुल सका।","تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.":"अनज़िप टूल लोड नहीं हो सका। कनेक्शन जाँचें।"},
"ur":{"درس من المنهج — اختر البلد والصف والمادة":"نصاب سے سبق — ملک، جماعت اور مضمون چنیں","لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.":"اس سبق کے سوالات نہیں آئے — خلاصے سے ابھی بنائیں، تقریباً ایک منٹ لگے گا۔","✨ ولّد الأسئلة الآن":"✨ ابھی سوالات بنائیں","⏳ نولّد البطاقات والاختبار…":"⏳ کارڈز اور کوئز بن رہے ہیں…","تعذر التوليد — أعد المحاولة.":"تیاری ناکام — دوبارہ کوشش کریں۔","العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل":"تصور کے ساتھ خود کھیلیں — اندر سب کچھ کام کرتا ہے","🔄 توليد تجربة جديدة":"🔄 نیا تجربہ بنائیں","🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار":"🧪 آپ کی لائیو لیب بن رہی ہے… ایک سے دو منٹ لگیں گے","وصلت تجربة فارغة — أعد المحاولة.":"خالی تجربہ ملا — دوبارہ کوشش کریں۔","✨ ابنِ تجربتي الحية":"✨ میری لائیو لیب بنائیں","لغة امتحاني":"میرے امتحان کی زبان","الشرح بلغتك، والمصطلحات بلغة الامتحان.":"وضاحت آپ کی زبان میں، اصطلاحات امتحان کی زبان میں۔","عام":"عام","حسنًا":"ٹھیک ہے","لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.":"آرکائیو میں پڑھنے کے قابل متن نہیں ملا۔ لیکچر کی PDF یا تصاویر اپ لوڈ کریں۔","الأرشيف فارغ من النصوص.":"آرکائیو میں کوئی متن نہیں۔","تعذّر فتح الأرشيف.":"آرکائیو کھولا نہیں جا سکا۔","تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.":"ان زپ ٹول لوڈ نہیں ہو سکا۔ اپنا کنکشن دیکھیں۔"},
"bn":{"درس من المنهج — اختر البلد والصف والمادة":"পাঠ্যক্রম থেকে পাঠ — দেশ, শ্রেণি ও বিষয় বাছুন","لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.":"এই পাঠের প্রশ্ন আসেনি — সারাংশ থেকে এখনই তৈরি করুন, প্রায় এক মিনিট লাগবে।","✨ ولّد الأسئلة الآن":"✨ এখনই প্রশ্ন তৈরি করুন","⏳ نولّد البطاقات والاختبار…":"⏳ কার্ড ও কুইজ তৈরি হচ্ছে…","تعذر التوليد — أعد المحاولة.":"তৈরি করা যায়নি — আবার চেষ্টা করুন।","العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل":"ধারণাটি নিজে হাতে পরখ করুন — ভেতরের সবকিছু কাজ করে","🔄 توليد تجربة جديدة":"🔄 নতুন পরীক্ষা তৈরি করুন","🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار":"🧪 আপনার লাইভ ল্যাব তৈরি হচ্ছে… এক থেকে দুই মিনিট লাগবে","وصلت تجربة فارغة — أعد المحاولة.":"খালি পরীক্ষা এসেছে — আবার চেষ্টা করুন।","✨ ابنِ تجربتي الحية":"✨ আমার লাইভ ল্যাব তৈরি করুন","لغة امتحاني":"আমার পরীক্ষার ভাষা","الشرح بلغتك، والمصطلحات بلغة الامتحان.":"ব্যাখ্যা আপনার ভাষায়, পরিভাষা পরীক্ষার ভাষায়।","عام":"সাধারণ","حسنًا":"ঠিক আছে","لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.":"আর্কাইভে পড়ার মতো কোনো লেখা নেই। লেকচারের PDF বা ছবি আপলোড করুন।","الأرشيف فارغ من النصوص.":"আর্কাইভে কোনো লেখা নেই।","تعذّر فتح الأرشيف.":"আর্কাইভ খোলা যায়নি।","تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.":"আনজিপ টুল লোড করা যায়নি। সংযোগ দেখুন।"},
"ne":{"درس من المنهج — اختر البلد والصف والمادة":"पाठ्यक्रमबाट पाठ — देश, कक्षा र विषय छान्नुहोस्","لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.":"यस पाठका प्रश्न आएनन् — सारांशबाट अहिले बनाउनुहोस्, करिब एक मिनेट लाग्छ।","✨ ولّد الأسئلة الآن":"✨ अहिले प्रश्न बनाउनुहोस्","⏳ نولّد البطاقات والاختبار…":"⏳ कार्ड र क्विज बन्दैछन्…","تعذر التوليد — أعد المحاولة.":"बनाउन सकिएन — फेरि प्रयास गर्नुहोस्।","العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل":"अवधारणासँग आफैँ खेल्नुहोस् — भित्रका सबै कुरा चल्छन्","🔄 توليد تجربة جديدة":"🔄 नयाँ प्रयोग बनाउनुहोस्","🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار":"🧪 तपाईंको लाइभ ल्याब बन्दैछ… एक-दुई मिनेट लाग्छ","وصلت تجربة فارغة — أعد المحاولة.":"खाली प्रयोग आयो — फेरि प्रयास गर्नुहोस्।","✨ ابنِ تجربتي الحية":"✨ मेरो लाइभ ल्याब बनाउनुहोस्","لغة امتحاني":"मेरो परीक्षाको भाषा","الشرح بلغتك، والمصطلحات بلغة الامتحان.":"व्याख्या तपाईंकै भाषामा, शब्दावली परीक्षाको भाषामा।","عام":"सामान्य","حسنًا":"ठीक छ","لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.":"अभिलेखमा पढ्न मिल्ने पाठ भेटिएन। लेक्चरको PDF वा तस्बिर अपलोड गर्नुहोस्।","الأرشيف فارغ من النصوص.":"अभिलेखमा कुनै पाठ छैन।","تعذّر فتح الأرشيف.":"अभिलेख खोल्न सकिएन।","تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.":"अनजिप उपकरण लोड हुन सकेन। जडान जाँच्नुहोस्।"},
"id":{"درس من المنهج — اختر البلد والصف والمادة":"Pelajaran dari kurikulum — pilih negara, kelas, dan mata pelajaran","لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.":"Pertanyaan untuk pelajaran ini belum tiba — buat sekarang dari ringkasan, sekitar satu menit.","✨ ولّد الأسئلة الآن":"✨ Buat pertanyaan sekarang","⏳ نولّد البطاقات والاختبار…":"⏳ Membuat kartu dan kuis…","تعذر التوليد — أعد المحاولة.":"Gagal membuat — coba lagi.","العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل":"Mainkan konsepnya sendiri — semuanya interaktif","🔄 توليد تجربة جديدة":"🔄 Buat percobaan baru","🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار":"🧪 Membangun lab langsungmu… butuh satu sampai dua menit","وصلت تجربة فارغة — أعد المحاولة.":"Percobaan kosong diterima — coba lagi.","✨ ابنِ تجربتي الحية":"✨ Bangun lab langsungku","لغة امتحاني":"Bahasa ujianku","الشرح بلغتك، والمصطلحات بلغة الامتحان.":"Penjelasan tetap dalam bahasamu; istilah mengikuti bahasa ujian.","عام":"Umum","حسنًا":"Oke","لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.":"Tidak ada teks yang bisa dibaca di dalam arsip. Unggah PDF atau gambar kuliah.","الأرشيف فارغ من النصوص.":"Arsip tidak berisi teks.","تعذّر فتح الأرشيف.":"Tidak bisa membuka arsip.","تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.":"Tidak bisa memuat alat ekstraksi. Periksa koneksimu."},
"fil":{"درس من المنهج — اختر البلد والصف والمادة":"Aralin mula sa kurikulum — piliin ang bansa, baitang at asignatura","لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.":"Hindi dumating ang mga tanong — gawin ito ngayon mula sa buod, mga isang minuto.","✨ ولّد الأسئلة الآن":"✨ Gumawa ng mga tanong","⏳ نولّد البطاقات والاختبار…":"⏳ Ginagawa ang cards at pagsusulit…","تعذر التوليد — أعد المحاولة.":"Nabigo ang paggawa — subukan muli.","العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل":"Laruin mo mismo ang konsepto — gumagana ang lahat sa loob","🔄 توليد تجربة جديدة":"🔄 Gumawa ng bagong eksperimento","🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار":"🧪 Binubuo ang iyong live lab… isa hanggang dalawang minuto","وصلت تجربة فارغة — أعد المحاولة.":"Walang laman ang eksperimento — subukan muli.","✨ ابنِ تجربتي الحية":"✨ Buuin ang aking live lab","لغة امتحاني":"Wika ng aking pagsusulit","الشرح بلغتك، والمصطلحات بلغة الامتحان.":"Nasa iyong wika ang paliwanag; ang mga termino ay sumusunod sa pagsusulit.","عام":"Pangkalahatan","حسنًا":"OK","لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.":"Walang mababasang teksto sa archive. Mag-upload ng PDF o mga larawan ng lektura.","الأرشيف فارغ من النصوص.":"Walang teksto ang archive.","تعذّر فتح الأرشيف.":"Hindi mabuksan ang archive.","تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.":"Hindi ma-load ang unzip tool. Suriin ang koneksyon."},
"tr":{"درس من المنهج — اختر البلد والصف والمادة":"Müfredattan ders — ülke, sınıf ve dersi seçin","لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.":"Bu dersin soruları gelmedi — özetten şimdi oluşturun, yaklaşık bir dakika sürer.","✨ ولّد الأسئلة الآن":"✨ Soruları şimdi oluştur","⏳ نولّد البطاقات والاختبار…":"⏳ Kartlar ve sınav hazırlanıyor…","تعذر التوليد — أعد المحاولة.":"Oluşturma başarısız — tekrar deneyin.","العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل":"Kavramla kendin oyna — içindeki her şey çalışıyor","🔄 توليد تجربة جديدة":"🔄 Yeni deney oluştur","🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار":"🧪 Canlı laboratuvarın hazırlanıyor… bir iki dakika sürer","وصلت تجربة فارغة — أعد المحاولة.":"Boş deney geldi — tekrar deneyin.","✨ ابنِ تجربتي الحية":"✨ Canlı laboratuvarımı oluştur","لغة امتحاني":"Sınav dilim","الشرح بلغتك، والمصطلحات بلغة الامتحان.":"Açıklama kendi dilinde; terimler sınav dilinde kalır.","عام":"Genel","حسنًا":"Tamam","لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.":"Arşivde okunabilir metin yok. Dersin PDF'sini veya görsellerini yükleyin.","الأرشيف فارغ من النصوص.":"Arşivde hiç metin yok.","تعذّر فتح الأرشيف.":"Arşiv açılamadı.","تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.":"Arşiv açma aracı yüklenemedi. Bağlantını kontrol et."},
"zh":{"درس من المنهج — اختر البلد والصف والمادة":"课程体系讲解——选择国家、年级和科目","لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.":"本课的题目未送达——现在可从摘要生成，约需一分钟。","✨ ولّد الأسئلة الآن":"✨ 立即生成题目","⏳ نولّد البطاقات والاختبار…":"⏳ 正在生成卡片和测验…","تعذر التوليد — أعد المحاولة.":"生成失败——请重试。","العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل":"亲手体验这个概念——里面的一切都可交互","🔄 توليد تجربة جديدة":"🔄 重新生成实验","🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار":"🧪 正在构建你的互动实验…需要一到两分钟","وصلت تجربة فارغة — أعد المحاولة.":"收到空实验——请重试。","✨ ابنِ تجربتي الحية":"✨ 构建我的互动实验","لغة امتحاني":"我的考试语言","الشرح بلغتك، والمصطلحات بلغة الامتحان.":"讲解用你的语言，术语沿用考试语言。","عام":"通用","حسنًا":"好的","لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.":"压缩包内没有可读文本。请上传讲义的 PDF 或图片。","الأرشيف فارغ من النصوص.":"压缩包内没有文本。","تعذّر فتح الأرشيف.":"无法打开压缩包。","تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.":"无法加载解压工具。请检查网络连接。"},
"ru":{"درس من المنهج — اختر البلد والصف والمادة":"Урок по программе — выберите страну, класс и предмет","لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.":"Вопросы к уроку не пришли — создайте их из конспекта примерно за минуту.","✨ ولّد الأسئلة الآن":"✨ Создать вопросы","⏳ نولّد البطاقات والاختبار…":"⏳ Создаём карточки и тест…","تعذر التوليد — أعد المحاولة.":"Не удалось создать — попробуйте снова.","العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل":"Поиграйте с понятием сами — внутри всё интерактивно","🔄 توليد تجربة جديدة":"🔄 Создать новый опыт","🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار":"🧪 Строим вашу живую лабораторию… одна-две минуты","وصلت تجربة فارغة — أعد المحاولة.":"Пришёл пустой опыт — попробуйте снова.","✨ ابنِ تجربتي الحية":"✨ Построить мою живую лабораторию","لغة امتحاني":"Язык моего экзамена","الشرح بلغتك، والمصطلحات بلغة الامتحان.":"Объяснение на вашем языке, термины — на языке экзамена.","عام":"Общее","حسنًا":"Хорошо","لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.":"В архиве нет читаемого текста. Загрузите PDF или изображения лекции.","الأرشيف فارغ من النصوص.":"В архиве нет текста.","تعذّر فتح الأرشيف.":"Не удалось открыть архив.","تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.":"Не удалось загрузить инструмент распаковки. Проверьте соединение."},
"es":{"درس من المنهج — اختر البلد والصف والمادة":"Lección del plan de estudios — elige país, grado y materia","لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.":"No llegaron las preguntas — genéralas ahora desde el resumen, tarda cerca de un minuto.","✨ ولّد الأسئلة الآن":"✨ Generar las preguntas","⏳ نولّد البطاقات والاختبار…":"⏳ Generando tarjetas y examen…","تعذر التوليد — أعد المحاولة.":"Falló la generación — inténtalo de nuevo.","العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل":"Juega tú mismo con el concepto — todo es interactivo","🔄 توليد تجربة جديدة":"🔄 Generar otro experimento","🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار":"🧪 Construyendo tu laboratorio en vivo… tarda uno o dos minutos","وصلت تجربة فارغة — أعد المحاولة.":"Llegó un experimento vacío — inténtalo de nuevo.","✨ ابنِ تجربتي الحية":"✨ Crear mi laboratorio en vivo","لغة امتحاني":"Idioma de mi examen","الشرح بلغتك، والمصطلحات بلغة الامتحان.":"La explicación va en tu idioma; los términos siguen el examen.","عام":"General","حسنًا":"De acuerdo","لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.":"No hay texto legible dentro del archivo. Sube un PDF o imágenes de la clase.","الأرشيف فارغ من النصوص.":"El archivo no contiene texto.","تعذّر فتح الأرشيف.":"No se pudo abrir el archivo.","تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.":"No se pudo cargar la herramienta de descompresión. Revisa tu conexión."},
"ml":{"درس من المنهج — اختر البلد والصف والمادة":"പാഠ്യപദ്ധതിയിൽ നിന്നുള്ള പാഠം — രാജ്യം, ക്ലാസ്, വിഷയം തിരഞ്ഞെടുക്കൂ","لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.":"ഈ പാഠത്തിന്റെ ചോദ്യങ്ങൾ എത്തിയില്ല — സംഗ്രഹത്തിൽ നിന്ന് ഇപ്പോൾ ഉണ്ടാക്കൂ, ഒരു മിനിറ്റോളം എടുക്കും.","✨ ولّد الأسئلة الآن":"✨ ഇപ്പോൾ ചോദ്യങ്ങൾ ഉണ്ടാക്കൂ","⏳ نولّد البطاقات والاختبار…":"⏳ കാർഡുകളും ക്വിസും ഉണ്ടാക്കുന്നു…","تعذر التوليد — أعد المحاولة.":"ഉണ്ടാക്കാനായില്ല — വീണ്ടും ശ്രമിക്കുക.","العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل":"ആശയവുമായി സ്വയം കളിക്കൂ — ഉള്ളിലെ എല്ലാം പ്രവർത്തിക്കും","🔄 توليد تجربة جديدة":"🔄 പുതിയ പരീക്ഷണം ഉണ്ടാക്കൂ","🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار":"🧪 നിങ്ങളുടെ ലൈവ് ലാബ് ഒരുങ്ങുന്നു… ഒന്നു രണ്ടു മിനിറ്റ് എടുക്കും","وصلت تجربة فارغة — أعد المحاولة.":"ശൂന്യമായ പരീക്ഷണം ലഭിച്ചു — വീണ്ടും ശ്രമിക്കുക.","✨ ابنِ تجربتي الحية":"✨ എന്റെ ലൈവ് ലാബ് ഉണ്ടാക്കൂ","لغة امتحاني":"എന്റെ പരീക്ഷയുടെ ഭാഷ","الشرح بلغتك، والمصطلحات بلغة الامتحان.":"വിശദീകരണം നിങ്ങളുടെ ഭാഷയിൽ; സാങ്കേതിക പദങ്ങൾ പരീക്ഷാ ഭാഷയിൽ.","عام":"പൊതുവായത്","حسنًا":"ശരി","لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.":"ആർക്കൈവിൽ വായിക്കാവുന്ന ടെക്സ്റ്റ് ഇല്ല. ലക്ചറിന്റെ PDF അല്ലെങ്കിൽ ചിത്രങ്ങൾ അപ്‌ലോഡ് ചെയ്യൂ.","الأرشيف فارغ من النصوص.":"ആർക്കൈവിൽ ടെക്സ്റ്റ് ഇല്ല.","تعذّر فتح الأرشيف.":"ആർക്കൈവ് തുറക്കാനായില്ല.","تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.":"അൺസിപ് ടൂൾ ലോഡ് ചെയ്യാനായില്ല. കണക്ഷൻ പരിശോധിക്കൂ."}
};
function eduL(ar, en){
  var l = (typeof lang !== 'undefined' && lang) ? lang : 'ar';
  /* دمج جدولين: EDU_XL (80 نصًا) أولًا ثم EDU_X (جلسة موازية، 18 نصًا) */
  /* v-audit-edu (x-i18n-3): الأرديّة لغتها لا العربيّة — تصل إلى EDU_X.ur، وما لا ترجمة أرديّة له إنجليزيّ كبقيّة اللغات
     (الاتّجاه rtl يبقى من RTL_LANGS) */
  if(l === 'ar') return ar;
  if(l === 'en') return en;
  var m = EDU_XL[ar];
  if(m && m[l]) return m[l];
  /* v-edu-plus: نصوص الإضافات (edu-plus.js / edu-algo.js) بجدولها الخاصّ بالـ14 لغة */
  var m2 = (typeof window !== 'undefined' && window.__EDU_XL2) ? window.__EDU_XL2[ar] : null;
  if(m2 && m2[l]) return m2[l];
  var x = (typeof EDU_X !== 'undefined') ? EDU_X[l] : null;
  if(x && x[ar]) return x[ar];
  return en;
}
/* v-tools-i18n-full: ترجمات لكل اللغات — المفتاح النص العربي الأصلي حرفيًا */
var EDU_XL = {
  '.': { fr:'.', hi:'।', bn:'।', ne:'।', id:'.', fil:'.', tr:'.', zh:'。', ru:'.', es:'.', ml:'.' },
  'أسئلة مقالية ✍️': { fr:'Questions rédactionnelles ✍️', hi:'लिखित प्रश्न ✍️', bn:'লিখিত প্রশ্ন ✍️', ne:'लिखित प्रश्नहरू ✍️', id:'Pertanyaan esai ✍️', fil:'Mga tanong na isinulat ✍️', tr:'Yazılı sorular ✍️', zh:'写作问题 ✍️', ru:'Письменные вопросы ✍️', es:'Preguntas por escrito ✍️', ml:'എഴുത്തുരൂപത്തിലുള്ള ചോദ്യങ്ങൾ ✍️' },
  'أساسي': { fr:'Basique', hi:'मूलभूत', bn:'মৌলिক', ne:'आधारभूत', id:'Dasar', fil:'Pangunahin', tr:'Temel', zh:'基础', ru:'Базовый', es:'Básico', ml:'അടിസ്ഥാനം' },
  'أصبتَ في:': { fr:'Vous avez couvert :', hi:'आपने कवर किया:', bn:'আপনি কভার করেছেন:', ne:'तपाईंले कभर गर्नुभयो:', id:'Anda mencakupi:', fil:'Saklaw ninyo:', tr:'Kapladığınız:', zh:'你涵盖的:', ru:'Вы охватили:', es:'Cubriste:', ml:'നിങ്ങൾ സംവരണം നടത്തിയത്:' },
  'أنهيت الأسئلة المقالية.': { fr:'Vous avez terminé les questions rédactionnelles.', hi:'आपने लिखित प्रश्नों को पूरा कर लिया।', bn:'আপনি লিখিত প্রশ্ন সম্পন্ন করেছেন।', ne:'तपाईंले लिखित प्रश्नहरू पूरा गर्नुभयो।', id:'Anda telah menyelesaikan pertanyaan esai.', fil:'Tapos mo na ang mga tanong na isinulat.', tr:'Yazılı soruları tamamladınız.', zh:'你已完成写作问题。', ru:'Вы завершили письменные вопросы.', es:'Has completado las preguntas por escrito.', ml:'നിങ്ങൾ എഴുത്തുരൂപത്തിലുള്ള ചോദ്യങ്ങൾ പൂർത്തിയാക്കി.' },
  'إعدادي / متوسط': { fr:'Collège', hi:'मध्य विद्यालय', bn:'মধ্য বিদ্যালয়', ne:'मध्य विद्यालय', id:'Sekolah menengah pertama', fil:'Middle school', tr:'Ortaokul', zh:'初中', ru:'Средняя школа', es:'Secundaria', ml:'മിഡിൽ സ്കൂൾ' },
  'إنهاء': { fr:'Terminer', hi:'समाप्त करें', bn:'শেষ করুন', ne:'पूरा गर्नुहोस्', id:'Selesai', fil:'Tapusin', tr:'Son', zh:'完成', ru:'Готово', es:'Terminar', ml:'പൂർത്തിയാക്കുക' },
  'ابتدائي': { fr:'Primaire', hi:'प्राथमिक', bn:'প্রাথমिক', ne:'प्राथमिक', id:'Dasar', fil:'Pangunahin', tr:'İlkokul', zh:'小学', ru:'Начальный', es:'Primaria', ml:'പ്രാഥമിക' },
  'اختر منهجك وبيانات الدرس، وبيتألف لك شرح كامل + بطاقات مراجعة + اختبار.': { fr:'Choisissez votre cursus et les détails de la leçon — vous obtenez une explication complète, des cartes mémoire et un quiz.', hi:'अपना पाठ्यक्रम और पाठ विवरण चुनें — आपको एक संपूर्ण व्याख्या, फ्लैशकार्ड और एक क्विज़ मिलता है।', bn:'আপনার পাঠ্যক্রম এবং পাঠ বিবরণ চয়ন করুন — আপনি সম্পূর্ণ ব্যাখ্যা, ফ্ল্যাশকার্ড এবং একটি কুইজ পাবেন।', ne:'आपको पाठ्यक्रम र पाठ विवरण चुनुहोस् — आपले सम्पूर्ण व्याख्या, ფ្ល្યាშកាដ្ ដ র क्विज पाउनुहुन्छ।', id:'Pilih kurikulum dan detail pelajaran Anda — Anda mendapatkan penjelasan lengkap, kartu memori, dan kuis.', fil:'Piliin ang iyong curriculum at mga detalye ng aralin — makakakuha ka ng kumpletong paliwanag, mga flashcard, at isang quiz.', tr:'Müfredatınızı ve ders ayrıntılarını seçin — tam bir açıklama, flaş kartlar ve bir sınav alırsınız.', zh:'选择您的课程和课程详细信息——您会获得完整的解释、闪卡和测验。', ru:'Выберите свою программу и детали урока — вы получите полное объяснение, карточки и тест.', es:'Elige tu currículo y detalles de la lección — obtendrás una explicación completa, tarjetas didácticas y un examen.', ml:'നിങ്ങളുടെ പാഠ്യപദ്ധതി ഒരുകൂട്ടം പാഠ വിശദാംശങ്ങൾ തിരഞ്ഞെടുക്കുക — നിങ്ങൾക്ക് സമ്പൂർണ ഇവിളിരി, ഫ്ലാഷകാർഡ്, ഒരു ക്വിസ് ലഭിക്കും.' },
  'اسم الدرس أو موضوعه': { fr:'Nom ou sujet de la leçon', hi:'पाठ का नाम या विषय', bn:'পাঠের নাম বা বিষয়', ne:'पाठको नाम वा विषय', id:'Nama atau topik pelajaran', fil:'Pangalan o paksa ng aralin', tr:'Ders adı veya konusu', zh:'课程名称或主题', ru:'Название или тема урока', es:'Nombre o tema de la lección', ml:'പാഠത്തിന്റെ പേര് അല്ലെങ്കിൽ വിഷയം' },
  'اكتب إجابتك أولًا.': { fr:'Écrivez d\'abord votre réponse.', hi:'पहले अपना उत्तर लिखें।', bn:'প্রথমে আপনার উত্তর লিখুন।', ne:'पहिले आपको उत्तर लेख्नुहोस्।', id:'Tulis jawaban Anda terlebih dahulu.', fil:'Isulat muna ang iyong sagot.', tr:'Önce cevabınızı yazın.', zh:'先写上你的答案。', ru:'Сначала напишите ваш ответ.', es:'Escribe tu respuesta primero.', ml:'ആദ്യം നിങ്ങളുടെ ഉത്തരം എഴുതുക।' },
  'اكتب إجابتك هنا…': { fr:'Écrivez votre réponse ici…', hi:'अपना उत्तर यहां लिखें…', bn:'এখানে আপনার উত্তর লিখুন…', ne:'यहाँ आपको उत्तर लेख्नुहोस्…', id:'Tulis jawaban Anda di sini…', fil:'Isulat ang iyong sagot dito…', tr:'Cevabınızı buraya yazın…', zh:'在此输入您的答案…', ru:'Напишите ваш ответ здесь…', es:'Escribe tu respuesta aquí…', ml:'നിങ്ങളുടെ ഉത്തരം ഇവിടെ എഴുതുക…' },
  'اكتب المادة واسم الدرس على الأقل.': { fr:'Entrez au moins la matière et le nom de la leçon.', hi:'कम से कम विषय और पाठ का नाम दर्ज करें।', bn:'অন্তত বিষय় এবং পাঠের নাম লিখুন।', ne:'कम्तिमा विषय र पाठको नाम इनपुट गर्नुहोस्।', id:'Masukkan setidaknya subjek dan nama pelajaran.', fil:'Ilagay ang hindi bababa sa paksa at pangalan ng aralin.', tr:'En azından konuyu ve ders adını girin.', zh:'请至少输入科目和课程名称。', ru:'Введите хотя бы предмет и название урока.', es:'Ingresa al menos la asignatura y el nombre de la lección.', ml:'കുറഞ്ഞത് വിഷയവും പാഠത്തിന്റെ പേരും നൽകുക।' },
  'الأردن': { fr:'Jordanie', hi:'जॉर्डन', bn:'জর্ডন', ne:'जर्डन', id:'Yordania', fil:'Jordan', tr:'Ürdün', zh:'约旦', ru:'Иордания', es:'Jordania', ml:'ജോര്ഡന്' },
  'الأرشيف فارغ من النصوص.': { fr:'L\'archive ne contient pas de texte.', hi:'संग्रह में कोई पाठ नहीं है।', bn:'আর্কাইভে কোনো পাঠ নেই।', ne:'संग्रह पाठ रहित छ।', id:'Arsip tidak mengandung teks.', fil:'Ang archive ay walang teksto.', tr:'Arşiv metin içermiyor.', zh:'存档不包含文本。', ru:'Архив не содержит текста.', es:'El archivo no contiene texto.', ml:'ആർക്കൈവിൽ വരാട്ടായ്‌ വില്ലുണ്ടായിട്ടില്ല.' },
  'الإمارات': { fr:'Émirats Arabes Unis', hi:'संयुक्त अरब अमीरात', bn:'সংযुক्ত আরব আমিরাত', ne:'संयुक्त अरब एमिरेट्स', id:'Uni Emirat Arab', fil:'United Arab Emirates', tr:'Birleşik Arap Emirlikleri', zh:'阿联酋', ru:'Объединенные Арабские Эмираты', es:'Emiratos Árabes Unidos', ml:'യുനൈറ്റഡ് അറബ് എമിരേറ്റ്സ്' },
  'البحرين': { fr:'Bahreïn', hi:'बहरीन', bn:'বাহরাইন', ne:'बहरैन', id:'Bahrain', fil:'Bahrain', tr:'Bahreyn', zh:'巴林', ru:'Бахрейн', es:'Baréin', ml:'ബഹ്റൈൻ' },
  'البلد / المنهج': { fr:'Pays / Cursus', hi:'देश / पाठ्यक्रम', bn:'দেশ / পাঠ্যक্रম', ne:'देश / पाठ्यक्रम', id:'Negara / Kurikulum', fil:'Bansa / Curriculum', tr:'Ülke / Müfredat', zh:'国家/课程', ru:'Страна / Программа', es:'País / Currículo', ml:'രാജ്യം / പാഠ്യപദ്ധതി' },
  'التالي': { fr:'Suivant', hi:'आगे', bn:'পরবর্তী', ne:'अर्को', id:'Berikutnya', fil:'Susunod', tr:'İleri', zh:'下一个', ru:'Далее', es:'Siguiente', ml:'അടുത്തത്' },
  'الجزائر': { fr:'Algérie', hi:'अल्जीरिया', bn:'আলজেরিয়া', ne:'अल्जेरिया', id:'Aljazair', fil:'Algeria', tr:'Cezayir', zh:'阿尔及利亚', ru:'Алжир', es:'Argelia', ml:'അൾജീരിയ' },
  'السعودية': { fr:'Arabie Saoudite', hi:'सऊदी अरब', bn:'সৌদি আরব', ne:'साउदी अरब', id:'Arab Saudi', fil:'Saudi Arabia', tr:'Suudi Arabistan', zh:'沙特阿拉伯', ru:'Саудовская Аравия', es:'Arabia Saudita', ml:'സൗദി അറേബിയ' },
  'السودان': { fr:'Soudan', hi:'सूडान', bn:'সুডান', ne:'सुडान', id:'Sudan', fil:'Sudan', tr:'Sudan', zh:'苏丹', ru:'Судан', es:'Sudán', ml:'സുഡാൻ' },
  'الشرح بلغتك، والمصطلحات بلغة الامتحان.': { fr:'Les explications restent dans votre langue; les termes suivent l\'examen.', hi:'व्याख्या आपकी भाषा में रहती है; शर्तें परीक्षा का पालन करती हैं।', bn:'ব্যাখ্যা আপনার ভাষায় থাকে; শর্তগুলি পরীক্ষা অনুসরণ করে।', ne:'व्याख्या आपको भाषामा रहन्छ; शर्तहरू परीक्षा अनुसरण गर्छन्।', id:'Penjelasan tetap dalam bahasa Anda; istilah mengikuti ujian.', fil:'Ang mga paliwanag ay nananatili sa inyong wika; ang mga tuntunin ay sumusunod sa pagsusulit.', tr:'Açıklamalar dilinizde kalır; terimler sınavı takip eder.', zh:'解释保持在您的语言中;术语跟随考试。', ru:'Объяснения остаются на вашем языке; условия следуют экзамену.', es:'Las explicaciones permanecen en tu idioma; los términos siguen el examen.', ml:'വിശദീകരണങ്ങൾ നിങ്ങളുടെ ഭാഷയിൽ തുടരുന്നു; നിബന്ധനകൾ പരീക്ഷ പിന്തുടരുന്നു।' },
  'الصف / السنة': { fr:'Classe / Année', hi:'कक्षा / वर्ष', bn:'শ্রেণী / বছর', ne:'कक्षा / वर्ष', id:'Kelas / Tahun', fil:'Taon / Taon', tr:'Sınıf / Yıl', zh:'年级/年份', ru:'Класс / Год', es:'Grado / Año', ml:'ക്ലാസ് / വർഷം' },
  'العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل': { fr:'Jouez avec le concept — tous les boutons dans l\'expérience fonctionnent', hi:'अवधारणा के साथ खेलें — प्रयोग में सभी बटन काम करते हैं', bn:'ধারণার সাথে খেলুন — অভিজ্ঞতায় সমস্ত বোতাম কাজ করে', ne:'अवधारणा संग खेल्नुहोस् — प्रयोगमा सबै बटन काम गर्छ', id:'Mainkan konsepnya — semua tombol dalam pengalaman berfungsi', fil:'Maglaro ng konsepto — gumagana ang lahat ng button sa karanasan', tr:'Konseptle oynayın — deneyimdeki tüm düğmeler çalışır', zh:'操作概念——实验中的所有按钮都有效', ru:'Поиграйте с концепцией — все кнопки в опыте работают', es:'Juega con el concepto — todos los botones en la experiencia funcionan', ml:'സങ്കല്പത്തോടൊപ്പം കളിക്കുക — അനുഭവത്തിലെ എല്ലാ ബട്ടണുകൾ പ്രവർത്തിക്കുന്നു' },
  'العراق': { fr:'Irak', hi:'इराक', bn:'ইরাক', ne:'इराक', id:'Irak', fil:'Iraq', tr:'Irak', zh:'伊拉克', ru:'Ирак', es:'Irak', ml:'ഇറാഖ്' },
  'الكويت': { fr:'Koweït', hi:'कुवैत', bn:'কুয়েত', ne:'कुवेत', id:'Kuwait', fil:'Kuwait', tr:'Kuveyt', zh:'科威特', ru:'Кувейт', es:'Kuwait', ml:'കുവൈറ്റ്' },
  'المادة': { fr:'Sujet', hi:'विषय', bn:'বিষয়', ne:'विषय', id:'Subjek', fil:'Paksa', tr:'Konu', zh:'科目', ru:'Предмет', es:'Asignatura', ml:'വിഷയം' },
  'المرحلة': { fr:'Étape', hi:'चरण', bn:'পর্যায়', ne:'चरण', id:'Tahap', fil:'Yugto', tr:'Aşama', zh:'阶段', ru:'Этап', es:'Etapa', ml:'ഘട്ടം' },
  'المغرب': { fr:'Maroc', hi:'मोरक्को', bn:'মরোক্কো', ne:'मोरोक्को', id:'Maroko', fil:'Morocco', tr:'Fas', zh:'摩洛哥', ru:'Марокко', es:'Marruecos', ml:'മൊറോക്കോ' },
  'اليمن': { fr:'Yémen', hi:'यमन', bn:'ইয়েমেন', ne:'यमन', id:'Yaman', fil:'Yemen', tr:'Yemen', zh:'也门', ru:'Йемен', es:'Yemen', ml:'യെമൻ' },
  'بكالوريا دولية IB': { fr:'Baccalauréat International IB', hi:'अंतर्राष्ट्रीय स्नातक IB', bn:'আন্তর্জাতিক বাকালরিয়া IB', ne:'अन्तर्राष्ट्रिय बाकालोरिया IB', id:'Baccalaureate Internasional IB', fil:'International Baccalaureate IB', tr:'Uluslararası Bakalorya IB', zh:'国际文凭课程IB', ru:'Международный бакалавриат IB', es:'Bachillerato Internacional IB', ml:'ഇന്റര്നാഷണൽ ബാക്കലാരിയറ്റ് IB' },
  'تعذر التوليد — أعد المحاولة.': { fr:'La génération a échoué — réessayez.', hi:'जनरेशन विफल — पुनः प्रयास करें।', bn:'তৈরি ব্যর্থ — আবার চেষ্টা করুন।', ne:'सृष्टि विफल — पुनः प्रयास गर्नुहोस्।', id:'Pembuatan gagal — coba lagi.', fil:'Ang paglikha ay nabigo — subukan muli.', tr:'Oluşturma başarısız — tekrar deneyin.', zh:'生成失败——请重试。', ru:'Создание не удалось — повторите попытку.', es:'La generación falló — inténtelo de nuevo.', ml:'സൃഷ്ടി പരാജയപ്പെട്ടു — വീണ്ടും ശ്രമിക്കുക।' },
  'تعذّر التصحيح.': { fr:'Évaluation impossible.', hi:'मूल्यांकन विफल।', bn:'মূল্যায়ন ব্যর্থ।', ne:'मूल्याङ्कन विफल।', id:'Penilaian gagal.', fil:'Ang pagsusuri ay nabigo.', tr:'Değerlendirme başarısız.', zh:'评分失败。', ru:'Ошибка оценивания.', es:'Calificación fallida.', ml:'മൂല്യനിർണയം പരാജയപ്പെട്ടു।' },
  'تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.': { fr:'Impossible de charger l\'outil de décompression. Vérifiez la connexion.', hi:'डीकम्प्रेस टूल लोड नहीं हो सका। कनेक्शन की जाँच करें।', bn:'ডিকম्প্রেস টুল লোড করতে ব্যর্থ। সংযোগ পরীক্ষা করুন।', ne:'डिकम्प्रेस टूल लोड गर्न असफल। जडान जाँच गर्नुहोस्।', id:'Gagal memuat alat dekompres. Periksa koneksi.', fil:'Napigil na mag-load ng decompress tool. Suriin ang koneksyon.', tr:'Sıkıştırma açma aracı yüklenemedi. Bağlantıyı kontrol edin.', zh:'无法加载解压工具。检查连接。', ru:'Не удалось загрузить инструмент распаковки. Проверьте соединение.', es:'No se pudo cargar la herramienta de descompresión. Verifica la conexión.', ml:'ഡികംപ്രെസ് ടൂൾ ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല. കണക്ഷൻ പരിശോധിക്കുക.' },
  'تعذّر فتح الأرشيف.': { fr:'Impossible d\'ouvrir l\'archive.', hi:'संग्रह खोलने में विफल।', bn:'আর্কাইভ খুলতে ব্যর्থ।', ne:'संग्रह खोल्न असफल।', id:'Gagal membuka arsip.', fil:'Napigil na buksan ang archive.', tr:'Arşiv açılamadı.', zh:'无法打开存档。', ru:'Не удалось открыть архив.', es:'No se pudo abrir el archivo.', ml:'ആർക്കൈവ് തുറക്കാൻ കഴിഞ്ഞില്ല.' },
  'تونس': { fr:'Tunisie', hi:'ट्यूनीशिया', bn:'তিউনিসিয়া', ne:'ट्यूनिसिया', id:'Tunisia', fil:'Tunisia', tr:'Tunus', zh:'突尼斯', ru:'Тунис', es:'Túnez', ml:'തുനീഷ്യ' },
  'ثانوي': { fr:'Lycée', hi:'उच्च विद्यालय', bn:'উচ্চ বিদ্যালয়', ne:'उच्च विद्यालय', id:'Sekolah menengah atas', fil:'High school', tr:'Lise', zh:'高中', ru:'Высшая школа', es:'Bachillerato', ml:'ഹൈസ്കൂൾ' },
  'جارٍ التصحيح…': { fr:'Évaluation en cours…', hi:'ग्रेडिंग चल रही है…', bn:'মূল্যায়ন চলছে…', ne:'मूल्याङ्कन हुँदैछ…', id:'Penilaian sedang berlangsung…', fil:'Pangungusapan ngayon…', tr:'Not veriliyor…', zh:'正在评分…', ru:'Выставляем оценку…', es:'Calificando…', ml:'കഥന ഗോതയ്ക്കുന്നു…' },
  'جامعة': { fr:'Université', hi:'विश्वविद्यालय', bn:'বিশ্ববিদ্যালয়', ne:'विश्वविद्यालय', id:'Universitas', fil:'University', tr:'Üniversite', zh:'大学', ru:'Университет', es:'Universidad', ml:'യൂനിവേഴ്സിറ്റി' },
  'حسنًا': { fr:'OK', hi:'ठीक है', bn:'ঠিক আছে', ne:'ठीक छ', id:'Baik', fil:'OK', tr:'Tamam', zh:'好的', ru:'ОК', es:'De acuerdo', ml:'ശരി' },
  'درس من المنهج — اختر البلد والصف والمادة': { fr:'Leçon du programme — choisissez le pays, le niveau et la matière', hi:'पाठ्यक्रम से पाठ — देश, कक्षा और विषय चुनें', bn:'পাঠ্যক্রম থেকে পাঠ — দেশ, শ্রেণী এবং বিষয় নির্বাচন করুন', ne:'पाठ्यक्रमबाट पाठ — देश, कक्षा र विषय चुनुहोस्', id:'Pelajaran dari kurikulum — pilih negara, kelas, dan mata pelajaran', fil:'Aralin mula sa curriculum — pumili ng bansa, taon at asignatura', tr:'Müfredat uyarınca ders — ülkeyi, sınıfı ve konuyu seçin', zh:'按教材学习——选择国家、年级和科目', ru:'Урок из программы — выберите страну, класс и предмет', es:'Lección del currículo — elige el país, grado y asignatura', ml:'പാഠ്യപദ്ധതിയിൽ നിന്നുള്ള പാഠം — രാജ്യം, ക്ലാസ്, വിഷയം എന്നിവ തിരഞ്ഞെടുക്കുക' },
  'راجع تصحيحي': { fr:'Contester ce classement', hi:'इस ग्रेडिंग को चुनौती दें', bn:'এই মূল্যায়নকে চ্যালেঞ্জ করুন', ne:'यो मूल्याङ्कनलाई चुनौती दिनुहोस्', id:'Sanggah penilaian ini', fil:'Pigilan ang rating na ito', tr:'Bu notayı itiraz et', zh:'对此评分提出异议', ru:'Оспорить эту оценку', es:'Disputar esta calificación', ml:'ഈ മൂല്യനിർണയത്തെ വെല്ലുവിളിക്കുക' },
  'راجع: ': { fr:'Voir: ', hi:'देखें: ', bn:'দেখুন: ', ne:'हेर्नुहोस्: ', id:'Lihat: ', fil:'Tingnan: ', tr:'Gözden geçirin: ', zh:'查看: ', ru:'Посмотрите: ', es:'Mira: ', ml:'പരിശോധിക്കുക: ' },
  'رجوع': { fr:'Retour', hi:'पीछे', bn:'পিছনে', ne:'पछाडि', id:'Kembali', fil:'Bumalik', tr:'Geri', zh:'返回', ru:'Назад', es:'Atrás', ml:'തിരികെ' },
  'ركّز مراجعتك على مستوى ': { fr:'Concentrez votre révision sur le niveau ', hi:'अपनी समीक्षा को स्तर पर केंद्रित करें ', bn:'আপনার পর্যালোচনা স্তরে মনোনিবেশ করুন ', ne:'आपको समीक्षा स्तरमा केंद्रित गर्नुहोस् ', id:'Fokuskan tinjauan Anda pada level ', fil:'Pokus ang iyong pag-aaral sa antas ', tr:'Gözden geçirişinizi düzeye odaklayın ', zh:'将您的复习重点放在', ru:'Сосредоточьте свой повтор на уровне ', es:'Concentra tu repaso en el nivel ', ml:'നിങ്ങളുടെ പരിശോധന തലത്തിൽ ശ്രദ്ധ കേന്ദ്രീകരിക്കുക ' },
  'سوريا': { fr:'Syrie', hi:'सीरिया', bn:'সিরিয়া', ne:'सिरिया', id:'Suriah', fil:'Siria', tr:'Suriye', zh:'叙利亚', ru:'Сирия', es:'Siria', ml:'സിറിയ' },
  'صحّح إجابتي': { fr:'Vérifier ma réponse', hi:'मेरे उत्तर को ग्रेड करें', bn:'আমার উত্তরের মূল্যায়ন করুন', ne:'मेरो उत्तरको मूल्याङ्कन गर्नुहोस्', id:'Nilai jawaban saya', fil:'Suriin ang aking sagot', tr:'Cevabımı değerlendir', zh:'评分我的答案', ru:'Оценить мой ответ', es:'Calificar mi respuesta', ml:'എന്റെ ഉത്തരം അളക്കുക' },
  'عام': { fr:'Général', hi:'सामान्य', bn:'সাধারণ', ne:'सामान्य', id:'Umum', fil:'Pangkalahatan', tr:'Genel', zh:'常规', ru:'Общий', es:'General', ml:'സാധാരണ' },
  'على أي أساس صُحِّحت إجابتي؟': { fr:'Sur quelle base ai-je été noté ?', hi:'मेरे उत्तर का मूल्यांकन किस आधार पर किया गया?', bn:'আমার উত্তরের মূল्यায়ন কী ভিত্তিতে করা হয়েছিল?', ne:'मेरो उत्तरको मूल्याङ्कन कस आधारमा गरिएको थियो?', id:'Atas dasar apa jawaban saya dinilai?', fil:'Sa anong batayan ako naranasan?', tr:'Cevabım hangi temelde değerlendirildi?', zh:'我的答案是根据什么标准评分的?', ru:'На каком основании мой ответ был оценен?', es:'¿Sobre qué base se calificó mi respuesta?', ml:'ഏത് അടിസ്ഥാനത്തിൽ എന്റെ ഉത്തരം മൂല്യനിർണയം ചെയ്തു?' },
  'عُمان': { fr:'Oman', hi:'ओमान', bn:'ওমান', ne:'ओमान', id:'Oman', fil:'Oman', tr:'Umman', zh:'阿曼', ru:'Оман', es:'Omán', ml:'ഒമാൻ' },
  'فلسطين': { fr:'Palestine', hi:'फिलिस्तीन', bn:'ফিলিস্তিন', ne:'प्यालेस्टिन', id:'Palestina', fil:'Palestine', tr:'Filistin', zh:'巴勒斯坦', ru:'Палестина', es:'Palestina', ml:'പാലസ്തീൻ' },
  'قطر': { fr:'Qatar', hi:'कतर', bn:'কাতার', ne:'कतार', id:'Qatar', fil:'Qatar', tr:'Katar', zh:'卡塔尔', ru:'Катар', es:'Catar', ml:'ഖതാർ' },
  'كلية / معهد': { fr:'Collège / Institut', hi:'कॉलेज / संस्थान', bn:'কলেজ / প্রতিষ্ঠান', ne:'कलेज / संस्थान', id:'Perguruan tinggi / Lembaga', fil:'College / Institute', tr:'Kolej / Enstitü', zh:'学院/机构', ru:'Колледж / Институт', es:'Colegio / Instituto', ml:'കോളേജ് / ഇൻസ്റ്റിറ്റ്യൂട്ട്' },
  'لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.': { fr:'Aucun texte lisible trouvé dans l\'archive. Téléversez une PDF ou des images du cours.', hi:'संग्रह में कोई पठनीय पाठ नहीं मिला। व्याख्यान का PDF या छवियाँ अपलोड करें।', bn:'আর্কাইভে কোনো পঠনযোগ্য পাঠ নেই। লেকচারের PDF বা ছবি আপলোড করুন।', ne:'संग्रहमा कोनै पठनीय पाठ नेई। व्याख्यानको PDF वा छविहरू अपलोड गर्नुहोस्।', id:'Tidak ada teks yang dapat dibaca dalam arsip. Unggah PDF atau gambar kuliah.', fil:'Walang nabasang teksto na nahanap sa archive. I-upload ang PDF o mga larawan ng lecture.', tr:'Arşivde okunabilir metin bulunamadı. Dersin PDF veya resimlerini yükleyin.', zh:'存档中找不到可读文本。上传讲座的PDF或图像。', ru:'В архиве не найден читаемый текст. Загрузите PDF или изображения лекции.', es:'No se encontró texto legible en el archivo. Sube PDF o imágenes de la clase.', ml:'ആർക്കൈവിൽ വായിക്കാൻ കഴിയുന്ന ടെക്സ്റ്റ് കണ്ടെത്തിയിട്ടില്ല. പ്രഭാഷണത്തിന്റെ PDF അല്ലെങ്കിൽ ചിത്രങ്ങൾ അപ്‌ലോഡ് ചെയ്യുക.' },
  'لبنان': { fr:'Liban', hi:'लेबनान', bn:'লেবানন', ne:'लेबनान', id:'Lebanon', fil:'Lebanon', tr:'Lübnan', zh:'黎巴嫩', ru:'Ливан', es:'Líbano', ml:'ലെബനൻ' },
  'لغة امتحاني': { fr:'Ma langue d\'examen', hi:'मेरी परीक्षा की भाषा', bn:'আমার পরীক্ষার ভাষা', ne:'मेरो परीक्षा को भाषा', id:'Bahasa ujian saya', fil:'Ang wika ng aking pagsusuli', tr:'Sınav dilim', zh:'我的考试语言', ru:'Язык моего экзамена', es:'Mi idioma de examen', ml:'എന്റെ പരീക്ഷാ ഭാഷ' },
  'لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.': { fr:'Les questions de cette leçon ne sont pas arrivées — générez-les maintenant à partir du résumé en environ une minute.', hi:'इस पाठ के प्रश्न नहीं आए — उन्हें अभी सारांश से लगभग एक मिनट में बनाएं।', bn:'এই পাঠের প্রশ্নগুলি পৌঁছায়নি — এখনই সারাংশ থেকে তা তৈরি করুন, প্রায় এক মিনিটে।', ne:'यो पाठको प्रश्नहरू आएनन् — अब सारांशबाट लगभग एक मिनिटमा उत्पन्न गर्नुहोस्।', id:'Pertanyaan pelajaran ini tidak tiba — buatnya sekarang dari ringkasan dalam sekitar satu menit.', fil:'Ang mga tanong ng araling ito ay hindi dumating — lumikha nito ngayon mula sa buod sa loob ng isang minuto.', tr:'Bu dersin soruları gelmedi — özetinden şimdi yaklaşık bir dakikada oluşturun.', zh:'这节课的问题没有到达——现在从摘要中生成，大约需要一分钟。', ru:'Вопросы к этому уроку не пришли — создайте их сейчас из резюме примерно за минуту.', es:'Las preguntas de esta lección no llegaron — généralas ahora del resumen en aproximadamente un minuto.', ml:'ഈ പാഠത്തിന്റെ ചോദ്യങ്ങൾ എത്തിയില്ല — അവ ഇപ്പോൾ സാരാംശത്തിൽ നിന്ന് ഉൽപ്പാദിപ്പിക്കുക, ഏകദേശം ഒരു മിനിറ്റിൽ.' },
  'لماذا ترى أن التصحيح غير منصف؟': { fr:'Pourquoi pensez-vous que la notation est injuste ?', hi:'आपको क्या लगता है कि ग्रेडिंग अनुचित है?', bn:'আপনি মনে করেন মূল्यায়ন অন्যায্য কেন?', ne:'तपाईंलाई किन लाग्छ कि मूल्याङ्कन अन्यायपूर्ण छ?', id:'Mengapa Anda pikir penilaian tidak adil?', fil:'Bakit mo iniisip na patas ang rating?', tr:'Notlandırmanın adil olmadığını neden düşünüyorsunuz?', zh:'你为什么认为评分不公平？', ru:'Почему вы думаете, что оценка несправедлива?', es:'¿Por qué crees que la calificación fue injusta?', ml:'നിങ്ങൾ കരുതുന്നത് എന്ത് വിധത്തിൽ മൂല്യനിർണയം അന്യായമാണ്?' },
  'ليبيا': { fr:'Libye', hi:'लीबिया', bn:'লিবিয়া', ne:'लिबिया', id:'Libya', fil:'Libya', tr:'Libya', zh:'利比亚', ru:'Ливия', es:'Libia', ml:'ലിബിയ' },
  'متقدّم': { fr:'Avancé', hi:'उन्नत', bn:'উন्নত', ne:'उन्नत', id:'Lanjutan', fil:'Advanced', tr:'İleri', zh:'高级', ru:'Продвинутый', es:'Avanzado', ml:'വിപുലീകൃതം' },
  'متوسط': { fr:'Intermédiaire', hi:'मध्यम', bn:'মধ্যম', ne:'मध्यम', id:'Menengah', fil:'Katamtaman', tr:'Orta', zh:'中级', ru:'Средний', es:'Intermedio', ml:'മധ്യം' },
  'مثال: الإمارات': { fr:'Ex: Émirats', hi:'उदा: संयुक्त अरब अमीरात', bn:'উদা: আরব আমিরাত', ne:'उदा: संयुक्त अरब एमिरेट्स', id:'Contoh: Uni Emirat Arab', fil:'Halimbawa: Mga UAE', tr:'Örn: Emiratlar', zh:'例如：阿联酋', ru:'Пр.: ОАЭ', es:'Ej: Emiratos', ml:'ഉദാ: UAE' },
  'مثال: الصف التاسع أو السنة الثانية': { fr:'Ex: 3ème ou 2ème année', hi:'उदा: 9वीं कक्षा या 2nd वर्ष', bn:'উদা: 9ম শ্রেণী বা 2য় বছর', ne:'उदा: 9वीं कक्षा वा 2को वर्ष', id:'Contoh: Kelas 9 atau Tahun 2', fil:'Halimbawa: Grade 9 o 2nd year', tr:'Örn: 9. Sınıf veya 2. Yıl', zh:'例如：9年级或2年', ru:'Пр.: 9-й класс или 2-й год', es:'Ej: 9º grado o 2º año', ml:'ഉദാ: 9-ാം ക്ലാസ് അല്ലെങ്കിൽ 2-ാം വർഷം' },
  'مثال: المعادلات التربيعية': { fr:'Ex: Équations du 2ème degré', hi:'उदा: द्विघातीय समीकरण', bn:'উদা: দ्વिঘাত সমীকरण', ne:'उदा: वर्गीय समीकरण', id:'Contoh: Persamaan kuadrat', fil:'Halimbawa: Quadratic equations', tr:'Örn: İkinci derece denklemler', zh:'例如：二次方程', ru:'Пр.: Квадратные уравнения', es:'Ej: Ecuaciones cuadráticas', ml:'ഉദാ: ഏകദേശ സമതുലാസമീകരണങ്ങൾ' },
  'مثال: رياضيات، فيزياء، أحياء…': { fr:'Ex: Maths, Physique, Biologie…', hi:'उदा: गणित, भौतिकी, जीव विज्ञान…', bn:'উদا: গणित, পদার्থবিজ্ঞান, জীববিজ্ঞান…', ne:'उदा: गणित, भौतिकी, जीव विज्ञान…', id:'Contoh: Matematika, Fisika, Biologi…', fil:'Halimbawa: Math, Physics, Biology…', tr:'Örn: Matematik, Fizik, Biyoloji…', zh:'例如：数学、物理、生物…', ru:'Пр.: Математика, Физика, Биология…', es:'Ej: Matemáticas, Física, Biología…', ml:'ഉദാ: ഗണിതം, ഭൌതികശാസ്ത്രം, ജീവശാസ്ത്രം…' },
  'مصر': { fr:'Égypte', hi:'मिस्र', bn:'মিশর', ne:'इजिप्ट', id:'Mesir', fil:'Ehipto', tr:'Mısır', zh:'埃及', ru:'Египет', es:'Egipto', ml:'ഈജിപ്ത്' },
  'منهج أمريكي': { fr:'Cursus américain', hi:'अमेरिकी पाठ्यक्रम', bn:'আমেরিকান পাঠ्यक्रम', ne:'अमेरिकी पाठ्यक्रम', id:'Kurikulum Amerika', fil:'American curriculum', tr:'Amerikan müfredat', zh:'美国课程', ru:'Американская программа', es:'Currículo americano', ml:'അമേരിക്കൻ പാഠ്യപദ്ധതി' },
  'منهج بريطاني IGCSE': { fr:'Cursus britannique IGCSE', hi:'ब्रिटिश पाठ्यक्रम IGCSE', bn:'ব्রিटিश IGCSE কারিকুলाম', ne:'ब्रिटिश IGCSE पाठ्यक्रम', id:'Kurikulum IGCSE Britania', fil:'British IGCSE curriculum', tr:'İngiliz IGCSE müfredat', zh:'英国IGCSE课程', ru:'Британская программа IGCSE', es:'Currículo IGCSE británico', ml:'ബ്രിട്ടീഷ് IGCSE പാഠ്യപദ്ധതി' },
  'نحوّل هذا الدرس إلى تجربة تفاعلية تلعب فيها بالمفهوم بيدك: منزلقات وأزرار ترى نتيجتها فورًا، ثم وضع تحدٍّ بنقاط. الدرس الذي تلعبه لا تنساه.': { fr:'Nous transformons cette leçon en un labo interactif : des curseurs et des boutons avec résultats instantanés, puis un mode défi avec points. Une leçon que vous pratiquez, vous ne l\'oubliez pas.', hi:'हम इस पाठ को एक इंटरैक्टिव लैब में परिवर्तित करते हैं: स्लाइडर और बटन तत्काल परिणाम के साथ, फिर अंक के साथ चुनौती मोड। एक पाठ जो आप अभ्यास करते हैं, आप इसे भूल नहीं सकते।', bn:'আমরা এই পাঠকে একটি ইন্টারেক्টিভ ল্যাবে রূপান্তরিত করি: স্লাইডার এবং বোতাম তাত्ক্ষণিক ফলাফল সহ, তারপর পয়েন্ট সহ চ্যালেঞ্জ মোড। একটি পাঠ যা আপনি অনুশীলন করেন, আপনি এটি ভুলবেন না।', ne:'हामी यो पाठलाई एक इन्टरैक्टिभ ल्यामा परिणत गर्छु: स्लाइडर र बटन तत्काल परिणाम सहित, त्यसपछि अङ्क सहित चुनौती मोड। एक पाठ जो तपाईंले अभ्यास गर्नुहुन्छ, तपाईंले यसलाई बिर्सन सक्नुहुन्न।', id:'Kami mengubah pelajaran ini menjadi lab interaktif: slider dan tombol dengan hasil instan, lalu mode tantangan dengan poin. Pelajaran yang Anda praktikkan, Anda tidak akan lupa.', fil:'Binabago namin ang araling ito sa isang interactive lab: mga slider at button na may agarang resulta, pagkatapos ay challenge mode na may puntos. Ang araling iyong ginagawa, hindi mo ito makakalimutan.', tr:'Bu dersi etkileşimli bir laba dönüştürüyoruz: kaydırıcılar ve düğmeler anlık sonuçlarla, ardından puan ile zorluk modu. Uyguladığınız bir ders, onu unutmazsınız.', zh:'我们将这节课转变为互动实验室：有即时结果的滑块和按钮，然后是带积分的挑战模式。你练习的课程，你永远不会忘记。', ru:'Мы превращаем этот урок в интерактивную лабораторию: ползунки и кнопки с мгновенными результатами, затем режим вызова с очками. Урок, который вы практикуете, вы не забудете.', es:'Transformamos esta lección en un laboratorio interactivo: deslizadores y botones con resultados instantáneos, luego modo desafío con puntos. Una lección que practicas, no la olvidas.', ml:'ഞങ്ങൾ ഈ പാഠത്തെ ഒരു ഇന്റരാക്ടിവ് ലാബിലേക്ക് പരിവർത്തിപ്പിക്കുന്നു: തൽക്ഷണ ഫലങ്ങളുള്ള സ്ലൈഡർ ഉപയോഗിച്ച് നിങ്ങൾ കളിക്കുന്ന കോൺസെപ്റ്റ്, തുടർന്ന് പോയിന്റുകൾ ഉപയോഗിച്ച് ചലഞ്ജ് മോഡ്. നിങ്ങൾ പരിശീലിക്കുന്ന പാഠം, നിങ്ങൾ അത് മറക്കില്ല.' },
  'نقصك:': { fr:'Vous avez manqué :', hi:'आप चूके:', bn:'আपনি মিস করেছেন:', ne:'तपाईंले छोडेको:', id:'Anda melewatkan:', fil:'Napabayaan ninyo:', tr:'Atladığınız:', zh:'你漏掉的:', ru:'Вы не учли:', es:'Te faltó:', ml:'നിങ്ങൾ നഷ്ടപ്പെടുത്തിയത്:' },
  'نوع الملف غير مدعوم هنا. رفع المحاضرة يقبل: PDF أو DOCX أو ZIP أو صور.\n\nأما ملفات الكود والمشاريع فتُرفع من زر 📎 إرفاق داخل المحادثة.': { fr:'Ce type de fichier n\'est pas supporté ici. Le téléversement accepte: PDF, DOCX, ZIP ou images.\n\nPour les fichiers de code et les projets, utilisez le bouton 📎 dans le chat.', hi:'यह फ़ाइल प्रकार यहां समर्थित नहीं है। अपलोड PDF, DOCX, ZIP या छवियाँ स्वीकार करता है।\n\nकोड और प्रोजेक्ट फ़ाइलों के लिए चैट में 📎 बटन का उपयोग करें।', bn:'এই ফাইল টাইপ এখানে সমর्থিত নয়। আপলোড PDF, DOCX, ZIP বা ছবি গ্রহণ করে।\n\nকোড এবং প্রজেক্ট ফাইলের জন্য চ্যাটে 📎 বোতাম ব্যবহার করুন।', ne:'यो फाइल प्रकार यहाँ समर्थित छैन। अपलोड PDF, DOCX, ZIP वा छवि स्वीकार गर्छ।\n\nकोड र प्रकल्प फाइलहरूको लागि च्याटमा 📎 बटन प्रयोग गर्नुहोस्।', id:'Jenis file ini tidak didukung di sini. Unggah menerima: PDF, DOCX, ZIP atau gambar.\n\nUntuk file kode dan proyek, gunakan tombol 📎 di obrolan.', fil:'Ang uri ng file na ito ay hindi sinusuportahan dito. Ang pag-upload ay tumatanggap ng: PDF, DOCX, ZIP o mga larawan.\n\nPara sa mga file ng code at proyekto, gamitin ang 📎 button sa chat.', tr:'Bu dosya türü burada desteklenmiyor. Yükleme kabul eder: PDF, DOCX, ZIP veya resimler.\n\nKod ve proje dosyaları için sohbette 📎 düğmesini kullanın.', zh:'此文件类型在此处不受支持。上载接受：PDF、DOCX、ZIP或图像。\n\n对于代码和项目文件，请使用聊天中的 📎 按钮。', ru:'Этот тип файла не поддерживается здесь. Загрузка принимает: PDF, DOCX, ZIP или изображения.\n\nДля файлов кода и проектов используйте кнопку 📎 в чате.', es:'Este tipo de archivo no es compatible aquí. La carga acepta: PDF, DOCX, ZIP o imágenes.\n\nPara archivos de código y proyectos, usa el botón 📎 en el chat.', ml:'ഈ ഫയൽ തരം ഇവിടെ പിന്തുണ നൽകുന്നില്ല. അപ്‌ലോഡ് സ്വീകരിക്കുന്നത്: PDF, DOCX, ZIP അല്ലെങ്കിൽ ചിത്രങ്ങൾ.\n\nകോഡ് ഫയലുകൾക്കും പ്രോജക്ട്ട്സിനും, ചാറ്റിലെ 📎 ബട്ടൺ ഉപയോഗിക്കുക.' },
  'هذا تقدير للمذاكرة، وليس درجة رسمية.': { fr:'C\'est une estimation d\'étude, pas une note officielle.', hi:'यह एक अध्ययन अनुमान है, एक आधिकारिक ग्रेड नहीं।', bn:'এটি একটি অধ্যয়ন অনুমান, একটি সরকারী গ্রেড নয়।', ne:'यो एक अध्ययन अनुमान हो, आधिकारिक ग्रेड होइन।', id:'Ini adalah perkiraan belajar, bukan nilai resmi.', fil:'Ito ay isang study estimate, hindi isang opisyal na grade.', tr:'Bu bir çalışma tahmini, resmi bir not değil.', zh:'这是学习估计，不是正式成绩。', ru:'Это оценка для обучения, а не официальная оценка.', es:'Esta es una estimación de estudio, no una calificación oficial.', ml:'ഇത് ഒരു പഠന കണക്കാണ്, ഒരു ഔദ്യോഗിക ഗ്രേഡ് അല്ല।' },
  'وصلت تجربة فارغة — أعد المحاولة.': { fr:'Expérience vide reçue — réessayez.', hi:'खाली अनुभव प्राप्त — फिर से प्रयास करें।', bn:'খালি অভিজ্ঞতা পেয়েছি — আবার চেষ্টা করুন।', ne:'खाली अनुभव प्राप्त — पुनः प्रयास गर्नुहोस्।', id:'Pengalaman kosong diterima — coba lagi.', fil:'Nakatanggap ng walang laman na karanasan — subukan muli.', tr:'Boş deneyim alındı — tekrar deneyin.', zh:'收到空白实验——请重试।', ru:'Получен пустой опыт — повторите попытку.', es:'Se recibió experiencia vacía — inténtelo de nuevo.', ml:'ശൂന്യമായ അനുഭവം ലഭിച്ചു — വീണ്ടും ശ്രമിക്കുക।' },
  '⏳ نولّد البطاقات والاختبار…': { fr:'⏳ Création de cartes et quiz…', hi:'⏳ कार्ड और प्रश्नोत्तरी बना रहे हैं…', bn:'⏳ কার्ড এবং কুইজ তৈরি করছি…', ne:'⏳ कार्ड र क्विज बनाइँदैछ…', id:'⏳ Membuat kartu और kuis…', fil:'⏳ Gumagawa ng mga card at quiz…', tr:'⏳ Kartlar ve sınav oluşturuluyor…', zh:'⏳ 正在生成卡片和测验…', ru:'⏳ Создаём карточки и тест…', es:'⏳ Generando tarjetas y examen…', ml:'⏳ കാർഡുകളും ക്വിസും സൃഷ്ടിക്കുന്നു…' },
  '✨ ألّف لي الدرس': { fr:'✨ Générer ma leçon', hi:'✨ मेरा पाठ बनाएं', bn:'✨ আমার پाঠ তৈরি করুন', ne:'✨ मेरो पाठ सृष्टि गर्नुहोस्', id:'✨ Buat pelajaran saya', fil:'✨ Lumikha ng aking aralin', tr:'✨ Dersimi oluştur', zh:'✨ 生成我的课程', ru:'✨ Создать мой урок', es:'✨ Generar mi lección', ml:'✨ എന്റെ പാഠം സൃഷ്ടിക്കുക' },
  '✨ ابنِ تجربتي الحية': { fr:'✨ Créer mon lab', hi:'✨ मेरा लाइव लैब बनाएं', bn:'✨ আমার লাইভ ল্যাব তৈরি করুন', ne:'✨ मेरو लाइभ ल्याब बनाउनुहोस्', id:'✨ Buat lab langsung saya', fil:'✨ Bumuo ng aking live lab', tr:'✨ Canlı labım oluştur', zh:'✨ 创建我的实时实验室', ru:'✨ Создать мой живой лаб', es:'✨ Crear mi lab en vivo', ml:'✨ എന്റെ ലൈവ് ലാബ് നിർമ്മിക്കുക' },
  '✨ ولّد الأسئلة الآن': { fr:'✨ Générer les questions maintenant', hi:'✨ अभी प्रश्न बनाएँ', bn:'✨ এখনই প्रশ्ন तৈরี করুন', ne:'✨ अहिले प्रश्न सृष्टि गर्नुहोस्', id:'✨ Buat pertanyaan sekarang', fil:'✨ Lumikha ng mga tanong ngayon', tr:'✨ Şimdi soruları oluşturun', zh:'✨ 现在生成问题', ru:'✨ Создать вопросы सейчас', es:'✨ Generar preguntas ahora', ml:'✨ ഇപ്പോൾ ചോദ്യങ്ങൾ സൃഷ്ടിക്കുക' },
  '🔄 توليد تجربة جديدة': { fr:'🔄 Régénérer', hi:'🔄 पुनः उत्पन्न करें', bn:'🔄 পুनরায় তৈরি করুন', ne:'🔄 पुनः सृष्टि गर्नुहोस्', id:'🔄 Buat ulang', fil:'🔄 Likhain muli', tr:'🔄 Yeniden oluştur', zh:'🔄 重新生成', ru:'🔄 Создать заново', es:'🔄 Regenerar', ml:'🔄 പുനരുൽപ്പാദിപ്പിക്കുക' },
  '🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار': { fr:'🧪 Création de votre labo en direct… cela prend une à deux minutes — ça en vaut la peine', hi:'🧪 आपकी लाइव लैब बनाई जा रही है… एक से دو मिनट लगते हैं — यह प्रतीक्षा के योग्य है', bn:'🧪 আপনার লাইভ ল্যাب তৈरी করা হচ্ছে… এক থেকে দuo मिनुट सময় लাগे — एट अपेক्षा करनwortühr योग्य', ne:'🧪 आपको लाइभ ल्याब बनाइँदैछु… एक देखि dui मिनेट लाग्छ — प्रतीक्षा गर्न योग्य', id:'🧪 Membuat lab langsung Anda… membutuhkan satu hingga dua menit — patut ditunggu', fil:'🧪 Binubuo ang iyong live lab… tumatagal ng isang hanggang dalawang minuto — karapat-dapat na maghintay', tr:'🧪 Canlı labınız oluşturuluyor… bir ila iki dakika sürer — beklemeye değer', zh:'🧪 正在创建您的实时实验室…需要一到两分钟——值得等待', ru:'🧪 Создаём ваш живой лабораторный опыт… нужно одну-две минуты — оно того стоит', es:'🧪 Creando tu laboratorio en vivo… toma uno o dos minutos — vale la pena esperar', ml:'🧪 നിങ്ങളുടെ ലൈവ് ലാബ് നിർമ്മിക്കുന്നു… ഒന്ന് മുതൽ രണ്ട് മിനിറ്റ് എടുക്കുന്നു — കാത്തിരിപ്പിന് യോഗ്യമാണ്' },
};
function getToken(){ try{ return (typeof authGet==='function'?authGet('aiapp_auth_token'):null)||localStorage.getItem('aiapp_auth_token')||sessionStorage.getItem('aiapp_auth_token')||''; }catch(e){ return ''; } }
/* v-audit-edu (srv-edu-bots-9): نصّ الخادم عربيّ وحده وكان يُرمى كما هو في واجهات الـ١٤ لغة. الخادم يرسل رمزًا (code)
   مع نصّه: العربيّة تقرأ نصّ الخادم (فيه العدد)، وبقيّة اللغات — والأرديّة منها — نصّ القاموس العامّ (t) بلغة الواجهة،
   وما لا رمز له خطأ الواجهة المترجم. reason = ما كتبه النموذج بلغة الطالب فيمرّ كما هو. */
function eduGT(k,fb){ try{ if(typeof t==='function'){ var v=t(k); if(v&&v!==k) return v; } }catch(e){ __swallow(e,'edu:gt'); } return fb; }
function eduErrText(j,status){
  var c=j&&j.code;
  if(c==='reason'&&j.error) return j.error;
  if(appLang()==='ar'&&j&&j.error) return j.error;
  if(c==='daily_cap') return j.scope==='guest'?eduGT('axEduCapGuest','You’ve reached today’s free limit — sign in or come back tomorrow.'):eduGT('axEduCapUser','You’ve reached today’s limit — come back tomorrow.');
  if(c==='unavailable') return eduGT('svcPaused',T('err'));
  if(c==='timeout') return eduGT('axEduErrSlow','This took longer than expected — try again now; it usually works right away.');
  if(c==='too_big'||status===413) return T('tooBig');
  return T('err');
}
function api(payload){
  payload=payload||{}; payload.token=getToken()||undefined;
  /* v-edu-upload (المالك ٤ أكتوبر: «طالبة رفعت الملف بدون أي تحليل»): ردّ غير JSON (413 من Vercel فوق ~4.5 م.ب، أو صفحة خطأ)
     كان يُرمى كخطأ تحليل غامض؛ وطلب معلّق لا ينتهي. الآن رسالة مفهومة ومهلة. */
  var ctl=null, tm=null; try{ ctl=new AbortController(); tm=setTimeout(function(){ try{ ctl.abort(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'edu:209'); /* guard-ok */ } },290000); }catch(e){ ctl=null; }
  return fetch('/api/edu',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:ctl?ctl.signal:undefined})
    .then(function(r){
      return r.text().then(function(txt){
        var j=null; try{ j=JSON.parse(txt); }catch(e){ j=null; }
        if(!r.ok||!j) throw new Error(eduErrText(j,r.status));
        return j;
      });
    }, function(){ throw new Error(T('err')); })
    .finally(function(){ if(tm) clearTimeout(tm); });
}
/* v-edu-upload: جسم الطلب في Vercel حدّه ~4.5 م.ب — والملفّ يكبر الثلث بالترميز. صور الآيفون (HEIC/عدّة م.ب) تُصغَّر
   وتُحوَّل JPEG في المتصفّح، والـPDF الكبير يُقرأ نصّه هنا (أو تُصوَّر صفحاته إن كان ممسوحًا) بدل إرساله كاملًا. */
var EDU_B64_BUDGET=3200000;
function eduShrinkImage(file,maxDim,q){
  return new Promise(function(res){
    try{
      var u=URL.createObjectURL(file), im=new Image();
      im.onload=function(){
        try{
          var k=Math.min(1,maxDim/Math.max(im.naturalWidth||1,im.naturalHeight||1));
          var c=document.createElement('canvas'); c.width=Math.max(1,Math.round((im.naturalWidth||1)*k)); c.height=Math.max(1,Math.round((im.naturalHeight||1)*k));
          var cx=c.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,c.width,c.height); cx.drawImage(im,0,0,c.width,c.height);
          URL.revokeObjectURL(u);
          res({base64:String(c.toDataURL('image/jpeg',q)).split(',')[1]||'',mime:'image/jpeg'});
        }catch(e){ res(null); }
      };
      im.onerror=function(){ try{ URL.revokeObjectURL(u); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'edu:236'); /* guard-ok */ } res(null); };
      im.src=u;
    }catch(e){ res(null); }
  });
}
function eduImagesForUpload(files){
  var steps=[[1600,0.82],[1200,0.72],[900,0.62]];
  function round(i){
    var st=steps[i];
    return Promise.all(files.map(function(f){
      return eduShrinkImage(f,st[0],st[1]).then(function(r){ return r||fileToBase64(f).then(function(b){ return {base64:b,mime:f.type}; }); });
    })).then(function(arr){
      var tot=arr.reduce(function(a,x){ return a+((x&&x.base64)||'').length; },0);
      if(tot>EDU_B64_BUDGET&&i<steps.length-1) return round(i+1);
      return arr;
    });
  }
  return round(0);
}
function eduPdfPayload(file){
  return fileToBase64(file).then(function(b64){
    if(b64.length<=EDU_B64_BUDGET) return {fileBase64:b64,mime:'application/pdf',fileName:file.name};
    if(typeof window.extractPdfText!=='function') throw new Error(T('tooBig'));
    return window.extractPdfText(file).then(function(txt){
      txt=String(txt||'').trim();
      if(txt.replace(/\s+/g,'').length>=300) return {text:txt.slice(0,200000),fileName:file.name};
      /* ممسوح ضوئيًّا (بلا نصّ): صفحات أولى كصور */
      return file.arrayBuffer().then(function(buf){ return window.__pdfjs.getDocument({data:buf}).promise; }).then(function(pdf){
        var out=[], used=0, n=Math.min(pdf.numPages,8);
        function page(i){
          if(i>n) return Promise.resolve();
          return pdf.getPage(i).then(function(pg){
            var vp0=pg.getViewport({scale:1}), sc=Math.min(2,1400/vp0.width), vp=pg.getViewport({scale:sc});
            var c=document.createElement('canvas'); c.width=Math.round(vp.width); c.height=Math.round(vp.height);
            return pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise.then(function(){
              var b=String(c.toDataURL('image/jpeg',0.7)).split(',')[1]||'';
              if(used+b.length>EDU_B64_BUDGET) return;
              used+=b.length; out.push({base64:b,mime:'image/jpeg'});
              return page(i+1);
            });
          });
        }
        return page(1).then(function(){ if(!out.length) throw new Error(T('tooBig')); return {images:out,fileName:file.name}; });
      });
    });
  });
}
/* ---------- guest local store ---------- */
function localLessons(){ try{ return JSON.parse(localStorage.getItem(LS_GUEST)||'[]')||[]; }catch(e){ return []; } }
function saveLocalLessons(arr){ try{ localStorage.setItem(LS_GUEST,JSON.stringify(arr.slice(0,60))); }catch(e){ __swallow(e, "save:index#7"); } }
/* ---------- streak ---------- */
function localStreak(){ try{ return JSON.parse(localStorage.getItem(LS_STREAK)||'{}')||{}; }catch(e){ return {}; } }
function bumpStreak(){
  try{
    var st=localStreak(); var today=new Date().toISOString().slice(0,10);
    if(st.lastActive!==today){
      var y=new Date(Date.now()-86400000).toISOString().slice(0,10);
      st.streak=(st.lastActive===y)?((st.streak||0)+1):1; st.lastActive=today;
      localStorage.setItem(LS_STREAK,JSON.stringify(st));
    }
    renderStreak();
  }catch(e){ __swallow(e, "save:index#8"); }
}
function mergeServerStreak(sv){
  try{
    if(!sv) return; var st=localStreak();
    if((sv.streak||0)>(st.streak||0)||(!st.lastActive&&sv.lastActive)){
      localStorage.setItem(LS_STREAK,JSON.stringify({streak:sv.streak||0,lastActive:sv.lastActive||st.lastActive||''}));
    }
    renderStreak();
  }catch(e){ __swallow(e, "save:index#9"); }
}
function renderStreak(){
  var el=document.getElementById('eduStreakBadge'); if(!el) return;
  var st=localStreak(); var n=st.streak||0;
  var today=new Date().toISOString().slice(0,10), y=new Date(Date.now()-86400000).toISOString().slice(0,10);
  if(st.lastActive!==today&&st.lastActive!==y) n=0;
  /* v-edu-hub-polish (تدقيق ١٨–١٩ أكتوبر): المعنى كان في 🔥 وحده فينزعه v-clean-ui ويبقى رقم يتيم — الرقم مع كلمته
     (العربيّ «أيام» من ٣ إلى ١٠ كقاعدة العدد)، وعنوان ووصف للقارئ من النصوص القائمة */
  var word=(appLang()==='ar'&&n>=3&&n<=10)?'أيام':T('streakWord'), lbl=eduL('يوم متتالٍ','day streak');
  el.style.display=n>0?'':'none'; el.textContent=n+' '+word; el.title=lbl; el.setAttribute('aria-label',lbl);
}
/* ---------- data layer (server for registered, localStorage for guests) ---------- */
/* v-audit-edu (srv-edu-bots-6): فشل الحفظ السحابيّ للمسجَّل (القاعدة ممتلئة، انقطاع) كان يكتب الدرس على الجهاز ويعرضه مرّة،
   ثمّ لا تعرضه «موادي» (قائمة الخادم وحدها) ولا يُفتح (404) — فيضيع بعد أوّل رجوع. الآن النسخة المحلّيّة موسومة
   pendingSync باسم صاحبها (pendingFor) ووقتها (pendingAt) = آخر كتابة لم تصل: تُدمج مع قائمة الخادم، وتُرفع في الفتحة
   التالية — ولو كان معرّفها في الخادم (أسئلة ولّدها لدرس قائم) — ثمّ تُزال، وأيّ حفظ ناجح للمعرّف يُزيلها، فلا تبقى نسخة
   قديمة تحجب الخادم أو تعيد درسًا حُذف من جهاز آخر. ضيف أو حساب آخر على الجهاز نفسه لا يراها ولا يرفعها لحسابه. */
function eduUser(){ try{ return String((typeof authGet==='function'?authGet('aiapp_username'):null)||localStorage.getItem('aiapp_username')||'').trim().toLowerCase(); }catch(e){ return ''; } }
function eduLocalFor(me){ return localLessons().filter(function(l){ return l&&(!l.pendingFor||l.pendingFor===me); }); }
function eduClean(l){ var c=Object.assign({},l); delete c.pendingSync; delete c.pendingFor; delete c.pendingAt; return c; }
function eduKeepLocal(lesson){
  var c=Object.assign(eduClean(lesson),{pendingSync:true,pendingFor:eduUser(),pendingAt:Date.now()});
  var arr=localLessons().filter(function(l){return l.id!==lesson.id;}); arr.unshift(c); saveLocalLessons(arr);
}
/* at: وقت النسخة المرفوعة — معلّق أحدث كُتب أثناء الرفع لا يُزال معها */
function eduDropPending(id,at){
  var me=eduUser();
  saveLocalLessons(localLessons().filter(function(x){ return !(x&&x.id===id&&x.pendingSync&&x.pendingFor===me&&(at==null||x.pendingAt===at)); }));
}
var eduSyncing={};
function eduFlushPending(l){
  if(eduSyncing[l.id]) return eduSyncing[l.id];
  return (eduSyncing[l.id]=api({action:'save',lesson:eduClean(l)}).then(function(j){
    if(!j||j.guest) return false;
    eduDropPending(l.id,l.pendingAt); return true;
  }).catch(function(e){ __swallow(e,'save:edu-resync'); return false; }).then(function(ok){ delete eduSyncing[l.id]; return ok; }));
}
function listLessons(){
  if(!getToken()) return Promise.resolve({lessons:eduLocalFor('')});
  return api({action:'list'}).then(function(j){
    if(j.guest) return {lessons:eduLocalFor('')};
    mergeServerStreak(j.streak);
    var me=eduUser(), out=(j.lessons||[]).slice(), ids={};
    out.forEach(function(l){ if(l&&l.id) ids[l.id]=1; });
    var mine=localLessons().filter(function(l){ return l&&l.pendingSync&&l.pendingFor===me; });
    mine.forEach(function(l){ eduFlushPending(l); });
    return {lessons:mine.filter(function(l){ return !ids[l.id]; }).concat(out)};
  }).catch(function(){ return {lessons:eduLocalFor(eduUser())}; });
}
/* الخادم أوّلًا: لا معلّق → نسخته. معلّق والخادم أجاب → يُرفع المعلّق الآن (هو آخر كتابة) — نجح فهو نسخة الخادم بلا وسم،
   وفشل (القاعدة لا تقبل الكتابة والقراءة تعمل) يبقى هو المعروض كي لا يرى الطالب درسه بلا أسئلة فيولّدها من حصّته ثانية.
   خطأ أو 404 → المعلّق إن وُجد. */
function getLesson(id){
  if(!getToken()){ var f=eduLocalFor('').filter(function(l){return l.id===id;})[0]; return f?Promise.resolve(f):Promise.reject(new Error(T('err'))); }
  var me=eduUser(), p=localLessons().filter(function(l){ return l&&l.id===id&&l.pendingSync&&l.pendingFor===me; })[0];
  return api({action:'get',id:id}).then(function(j){
    if(j.guest){ var f=eduLocalFor('').filter(function(l){return l.id===id;})[0]; if(!f) throw new Error(T('err')); return f; }
    if(!p) return j.lesson;
    return eduFlushPending(p).then(function(ok){ return ok?eduClean(p):p; });
  }, function(e){ if(p) return p; throw e; });
}
function persistLesson(lesson){
  bumpStreak();
  delete lesson.pendingSync; delete lesson.pendingFor; delete lesson.pendingAt; /* v-audit-edu: وسوم الجهاز لا تُحفظ مع الدرس */
  if(!getToken()){ var arr=localLessons().filter(function(l){return l.id!==lesson.id;}); arr.unshift(lesson); saveLocalLessons(arr); return Promise.resolve(lesson.id); }
  return api({action:'save',lesson:lesson}).then(function(j){
    if(j.guest){ var arr=localLessons().filter(function(l){return l.id!==lesson.id;}); arr.unshift(lesson); saveLocalLessons(arr); return lesson.id; }
    if(lesson.id) eduDropPending(lesson.id); /* v-audit-edu: حُفظ — نسخته المعلّقة القديمة لا تحجب الخادم */
    return j.id;
  });
}
function deleteLesson(id){
  if(!getToken()){ saveLocalLessons(localLessons().filter(function(l){return l.id!==id;})); return Promise.resolve(); }
  /* v-audit-edu: الحذف ينتظر رفع معلّقه إن كان في الطريق — فلا يصل الرفع بعد الحذف فيعيده */
  return Promise.resolve(eduSyncing[id]).then(function(){ return api({action:'delete',id:id}); }).then(function(j){ if(j.guest) saveLocalLessons(localLessons().filter(function(l){return l.id!==id;}));
    else saveLocalLessons(localLessons().filter(function(l){ return !(l.id===id&&l.pendingSync); })); /* v-audit-edu: المعلّق المحذوف لا يعود ولا يُرفع */ });
}
function saveProgress(id,fields){
  bumpStreak();
  var arr=localLessons(); var found=null;
  arr.forEach(function(l){ if(l.id===id){ found=l; if(typeof fields.bestScore==='number') l.bestScore=Math.max(l.bestScore||0,fields.bestScore); if(typeof fields.cardsKnown==='number') l.cardsKnown=fields.cardsKnown;
    if(fields.scores){ l.scores=l.scores||{}; ['basic','mid','advanced'].forEach(function(k){ if(typeof fields.scores[k]==='number') l.scores[k]=Math.max(l.scores[k]||0,fields.scores[k]); }); } } });
  if(found) saveLocalLessons(arr);
  if(!getToken()) return Promise.resolve();
  var p={action:'progress',id:id}; if(typeof fields.bestScore==='number') p.bestScore=fields.bestScore; if(typeof fields.cardsKnown==='number') p.cardsKnown=fields.cardsKnown; if(fields.scores) p.scores=fields.scores;
  return api(p).then(function(j){ if(j&&j.streak) mergeServerStreak(j.streak); }).catch(function(){});
}
/* ---------- mini markdown renderer ---------- */
/* v-edu-render (فحص التعليم ٢٣ سبتمبر): العارض كان يفهم العناوين والقوائم والخطّ العريض فقط —
   المعادلات والجداول وصناديق الكود تظهر نصًّا خامًا، فدروس الرياضيّات والفيزياء والخوارزميّات
   مكسورة. الآن: ```كود```، جداول |أ|ب|، اقتباس >، ومعادلات $…$ و$$…$$ و\(…\) و\[…\] تُرسم بلا
   مكتبة (كسور مكدّسة، أسس، جذور، رموز يونانيّة ورياضيّة) واتّجاهها يسار-يمين. كلّ نصّ يُهرَّب أوّلًا. */
var MATH_SYM={times:'×',cdot:'·',div:'÷',pm:'±',mp:'∓',leq:'≤',le:'≤',geq:'≥',ge:'≥',neq:'≠',ne:'≠',approx:'≈',equiv:'≡',infty:'∞',
  pi:'π',alpha:'α',beta:'β',gamma:'γ',delta:'δ',Delta:'Δ',epsilon:'ε',theta:'θ',lambda:'λ',mu:'μ',sigma:'σ',Sigma:'Σ',phi:'φ',omega:'ω',Omega:'Ω',rho:'ρ',tau:'τ',
  sum:'Σ',prod:'∏',int:'∫',partial:'∂',nabla:'∇',rightarrow:'→',to:'→',leftarrow:'←',Rightarrow:'⇒',Leftrightarrow:'⇔',in:'∈',notin:'∉',subset:'⊂',cup:'∪',cap:'∩',
  forall:'∀',bmod:'mod',pmod:'mod',exists:'∃',angle:'∠',degree:'°',circ:'°',perp:'⊥',parallel:'∥',ldots:'…',cdots:'⋯',log:'log',ln:'ln',sin:'sin',cos:'cos',tan:'tan',lim:'lim',max:'max',min:'min'};
function mathHtml(src){
  var s=esc(src).replace(/\\left|\\right/g,'').replace(/\\[,;:! ]/g,' ').replace(/\\(?:text|mathrm|mathbf|operatorname)\{([^{}]*)\}/g,'$1');
  for(var n=0;n<12;n++){
    var t=s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g,'<span class="eduFrac"><span>$1</span><span>$2</span></span>')
      .replace(/\\sqrt\{([^{}]*)\}/g,'√<span class="eduSqrt">$1</span>')
      .replace(/\^\{([^{}]*)\}/g,'<sup>$1</sup>').replace(/_\{([^{}]*)\}/g,'<sub>$1</sub>');
    if(t===s) break; s=t;
  }
  s=s.replace(/\^([A-Za-z0-9+\-−])/g,'<sup>$1</sup>').replace(/_([A-Za-z0-9])/g,'<sub>$1</sub>')
    .replace(/\\([A-Za-z]+)/g,function(m,w){ return MATH_SYM.hasOwnProperty(w)?MATH_SYM[w]:w; })
    .replace(/[{}]/g,'');
  return s;
}
function md(src){
  var lines=String(src||'').split(/\r?\n/); var out=[],list=null,k=0;
  function closeList(){ if(list){ out.push(list==='ul'?'</ul>':'</ol>'); list=null; } }
  function inline(s){
    var keep=[];
    function hold(h){ keep.push(h); return '\u0000'+(keep.length-1)+'\u0000'; }
    s=String(s).replace(/`([^`]+)`/g,function(m,c){ return hold('<code dir="ltr">'+esc(c)+'</code>'); })
      .replace(/\$\$([^$]+)\$\$|\\\((.+?)\\\)|\$([^\s$](?:[^$\n]*?[^\s$])?)\$/g,function(m,a,b,c){ return hold('<span class="eduMath" dir="ltr">'+mathHtml(a||b||c)+'</span>'); });
    return esc(s).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\*([^*\s][^*]*)\*/g,'<i>$1</i>')
      .replace(/\u0000(\d+)\u0000/g,function(m,n){ return keep[+n]; });
  }
  function cells(t){ return t.replace(/^\|/,'').replace(/\|$/,'').split('|').map(function(c){ return c.trim(); }); }
  while(k<lines.length){
    var ln=lines[k], t=ln.trim();
    var fence=t.match(/^```\s*([\w+#-]*)/);
    if(fence){
      closeList(); var code=[]; k++;
      while(k<lines.length && !/^\s*```/.test(lines[k])){ code.push(lines[k]); k++; }
      k++;
      out.push('<pre class="eduCode" dir="ltr">'+(fence[1]?'<span class="eduCodeLang">'+esc(fence[1])+'</span>':'')+'<code>'+esc(code.join('\n'))+'</code></pre>');
      continue;
    }
    var blockMath=t.match(/^\$\$(.*)$/)||t.match(/^\\\[(.*)$/);
    if(blockMath){
      closeList(); var endRe=/^\$\$/.test(t)?/\$\$\s*$/:/\\\]\s*$/; var buf=blockMath[1];
      if(!endRe.test(buf)){ k++; while(k<lines.length && !endRe.test(lines[k])){ buf+=' '+lines[k].trim(); k++; } if(k<lines.length) buf+=' '+lines[k].trim(); }
      k++;
      out.push('<div class="eduMathBlock" dir="ltr">'+mathHtml(buf.replace(endRe,''))+'</div>');
      continue;
    }
    if(/^\|.*\|$/.test(t) && k+1<lines.length && /^\|?\s*:?-{2,}/.test(lines[k+1].trim())){
      closeList(); var head=cells(t); k+=2; var rows=[];
      while(k<lines.length && /^\|.*\|$/.test(lines[k].trim())){ rows.push(cells(lines[k].trim())); k++; }
      out.push('<div class="eduTblWrap"><table class="eduTbl"><thead><tr>'+head.map(function(c){ return '<th>'+inline(c)+'</th>'; }).join('')+'</tr></thead><tbody>'
        +rows.map(function(r){ return '<tr>'+r.map(function(c){ return '<td>'+inline(c)+'</td>'; }).join('')+'</tr>'; }).join('')+'</tbody></table></div>');
      continue;
    }
    k++;
    if(!t){ closeList(); continue; }
    /* v-edu-hr (تدقيق ١٨–١٩ أكتوبر «ردّ المعلّم يعرض --- كنصّ»؛ الدفعة ٤، من حزمة b9 في ten-a): «---» فاصل بالفراغ لا بخطّ (v-no-lines) ولا نصًّا خامًا */
    /* v-edu-dir (الدفعة ٥، من v-edu-hub-polish في ten-a): كلّ كتلة dir="auto" باتّجاه نصّها — ملخّص الدرس العربيّ في الواجهة الإنجليزيّة
       كان LTR فتذهب النقطة والنقطتان للجهة الخاطئة. القائمة على ul/ol وحدها (auto يتخطّى الأبناء ذوي dir فتصير LTR والنقاط خارجها). */
    if(/^([-*_])\1{2,}$/.test(t)){ closeList(); out.push('<div class="eduGap" style="height:10px"></div>'); continue; }
    var h=t.match(/^(#{1,6})\s+(.*)$/);
    if(h){ closeList(); var lv=Math.min(h[1].length+2,5); out.push('<h'+lv+' dir="auto">'+inline(h[2])+'</h'+lv+'>'); continue; }
    var bq=t.match(/^>\s?(.*)$/);
    if(bq){ closeList(); out.push('<blockquote dir="auto">'+inline(bq[1])+'</blockquote>'); continue; }
    var ul=t.match(/^[-*•]\s+(.*)$/);
    if(ul){ if(list!=='ul'){ closeList(); out.push('<ul dir="auto">'); list='ul'; } out.push('<li>'+inline(ul[1])+'</li>'); continue; }
    var ol=t.match(/^\d+[.)]\s+(.*)$/);
    if(ol){ if(list!=='ol'){ closeList(); out.push('<ol dir="auto">'); list='ol'; } out.push('<li>'+inline(ol[1])+'</li>'); continue; }
    closeList(); out.push('<p dir="auto">'+inline(t)+'</p>');
  }
  closeList(); return out.join('');
}
/* ---------- view engine ---------- */
var modal=document.getElementById('eduHubModal');
var body=document.getElementById('eduBody');
var backBtn=document.getElementById('eduBackBtn');
var navStack=[];
var eduUpCloseFn=null; /* v-edu-upform: إغلاق بطاقة الرفع المفتوحة — يناديه closeModal وshowHome والسحب للرجوع */
function setBack(show){ backBtn.style.display=show?'':'none'; }
function openModal(){
  modal.classList.add('open');
  modal.setAttribute('dir',isRTL()?'rtl':'ltr');
  document.getElementById('eduTitleTxt').textContent=T('title');
  renderStreak(); showHome();
}
function closeModal(){ if(eduUpCloseFn) eduUpCloseFn(); modal.classList.remove('open'); navStack=[]; }
/* v-edu-upform (مراجعة): السحب للرجوع يغلق بطاقة الرفع أوّلًا لا التعليم كلّه (نمط ptOverlay في app-10) */
(function(){ var prev=modal.__omranSwipeBackStep; modal.__omranSwipeBackStep=function(){ if(eduUpCloseFn){ eduUpCloseFn(); return true; } return typeof prev==='function'?prev():false; }; })();
document.getElementById('eduCloseBtn').onclick=closeModal;
backBtn.onclick=function(){ var fn=navStack.pop(); if(fn) fn(); else showHome(); };
modal.addEventListener('click',function(e){ if(e.target===modal) closeModal(); });
/* ---------- HOME ---------- */
function subjectColor(subjects,name){ var i=subjects.indexOf(name); return PALETTE[(i>=0?i:subjects.length)%PALETTE.length]; }
function showHome(){
  setBack(false); navStack=[]; if(eduUpCloseFn) eduUpCloseFn(); /* v-edu-upform: لا تبقى بطاقة رفع معلّقة فوق شاشة جديدة */
  body.innerHTML=''
   +'<button class="eduUploadBtn" id="eduUploadBtn">'
   +'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"></path><path d="M5 12h14"></path></svg>'
   +'<span>'+esc(T('upload'))+'</span></button>'
   +'<input type="file" id="eduFileInput" accept=".pdf,.docx,.zip,image/*" multiple style="display:none;">'
   +'<button class="eduPasteToggle" id="eduPasteToggle">'+esc(T('orPaste'))+'</button>'
   +'<div class="eduPasteArea" id="eduPasteArea">'
   +'<textarea id="eduPasteTxt" placeholder="'+esc(T('pastePh'))+'"></textarea>'
   +'<button class="eduPrimary" id="eduAnalyzeTxtBtn">'+esc(T('analyze'))+'</button></div>'
   +'<button class="eduUploadBtn" id="eduCurricBtn" style="margin-top:10px;"><span style="font-size:20px;">📚</span><span>'+esc(eduL('درس من المنهج — اختر البلد والصف والمادة','Lesson from curriculum — pick country, grade & subject'))+'</span></button>'
   +'<div id="eduPlusHome"></div>' /* v-edu-plus: المسار الجاهز · حلّ مسألة · مراجعة اليوم · تقدّمي */
   +(getToken()?'':'<div class="eduNote">'+esc(T('guestNote'))+'</div>')
   +eduExamLangControl()
   +'<div class="eduSecTitle">'+esc(T('mySubjects'))+'</div>'
   +'<div id="eduSubjWrap"><div class="eduEmpty">…</div></div>'
   +'<div id="eduUpWrap"></div>' /* v-edu-upform: «محاضراتك المرفوعة» تحت «موادي» */
   /* v306: entry to the OLD education modal so nothing old is lost */
   +'<div class="eduLessonRow" id="eduOldEduRow" style="margin-top:18px;">'
   +'<div class="eduLessonTitle">'+esc(T('oldEdu'))+'</div>'
   +'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="opacity:.7;'+(isRTL()?'transform:scaleX(-1);':'')+'"><polyline points="9 18 15 12 9 6"></polyline></svg></div>';
  bindEduExamLang();
  document.getElementById('eduUploadBtn').onclick=showUploadForm; /* v-edu-upform (تصميم المالك): النموذج أوّلًا، ثمّ المسار القائم نفسه */
  document.getElementById('eduFileInput').onchange=function(){
    // احتفظ بالملفات قبل تفريغ الحقل (خصوصًا في Safari)، واستدعِ النسخة
    // المعلنة صراحةً كي لا تنكسر صفحات/كاش قديمة كانت تستدعي handleFiles عالميًا.
    // v-edu-ios-files (فيديو المالك ٤ أكتوبر: آيفون — اختار الملف وضغط «فتح» ولا شيء يحدث): this.files في سفاري قائمة حيّة
    // يفرّغها this.value='' فيصل handleFiles صفر ملفّات ويرجع بصمت (كروم يعطي قائمة جديدة فكان يعمل هناك). نسخة مصفوفة أوّلًا.
    var selected=Array.prototype.slice.call(this.files||[]);
    this.value='';
    if(typeof window.handleFiles==='function') window.handleFiles(selected);
    else if(typeof handleFiles==='function') handleFiles(selected);
    else { alert(T('err')); }
  };
  document.getElementById('eduPasteToggle').onclick=function(){ var a=document.getElementById('eduPasteArea'); a.style.display=a.style.display==='block'?'none':'block'; };
  document.getElementById('eduAnalyzeTxtBtn').onclick=function(){
    var txt=(document.getElementById('eduPasteTxt').value||'').trim();
    if(!txt) return;
    processContent({text:txt,lang:appLang()});
  };
  var __cb=document.getElementById('eduCurricBtn'); if(__cb) __cb.onclick=showCurriculum;
  var oldRow=document.getElementById('eduOldEduRow');
  /* v-edu-hub-polish (تدقيق ١٨–١٩ أكتوبر): كان يغلق المركز قبل الفتح فيرجعك Esc إلى الأدوات — الصانع القديم فوق المركز (10050) فيُغلَق وحده */
  if(oldRow) oldRow.onclick=function(){ var om=document.getElementById('omranEduModal'); if(om) om.style.zIndex='10060'; if(typeof window.openOmranEduModal==='function') window.openOmranEduModal(); };
  listLessons().then(function(r){ renderSubjects(r.lessons||[]); renderUploads(r.lessons||[]); }).catch(function(){ renderSubjects([]); });
  if(window.__eduPlus&&window.__eduPlus.home){ try{ window.__eduPlus.home(document.getElementById('eduPlusHome')); }catch(e){ __swallow(e,'edu:plus-home'); } }
}
function renderSubjects(lessons){
  var wrap=document.getElementById('eduSubjWrap'); if(!wrap) return;
  if(!lessons.length){ wrap.innerHTML='<div class="eduEmpty">'+esc(T('empty'))+'</div>'; return; }
  var bySub={},order=[];
  lessons.forEach(function(l){ var s=l.subject||'—'; if(!bySub[s]){ bySub[s]=[]; order.push(s); } bySub[s].push(l); });
  var html='<div class="eduSubjGrid">';
  order.forEach(function(s,idx){
    var arr=bySub[s]; var col=PALETTE[idx%PALETTE.length];
    var scored=arr.filter(function(l){ return typeof l.bestScore==='number'&&l.bestScore!==null; });
    var avg=scored.length?Math.round(scored.reduce(function(a,l){return a+l.bestScore;},0)/scored.length):0;
    html+='<div class="eduSubjCard" data-sub="'+esc(s)+'" style="background:linear-gradient(150deg,'+col+'33,'+col+'14);border-color:'+col+'55;">'
      +'<div><div class="eduSubjName">'+esc(s)+'</div>'
      +'<div class="eduSubjCount">'+arr.length+' '+esc(T('lessonsWord'))+(scored.length?' · '+avg+'%':'')+'</div></div>'
      +'<div class="eduBar"><i style="width:'+avg+'%;background:'+col+';"></i></div></div>';
  });
  html+='</div>';
  wrap.innerHTML=html;
  wrap.querySelectorAll('.eduSubjCard').forEach(function(c){
    c.onclick=function(){ showLessons(c.getAttribute('data-sub'),lessons); };
  });
}
/* ---------- lessons list ---------- */
function showLessons(subject,lessons){
  setBack(true); navStack=[showHome];
  var arr=(lessons||[]).filter(function(l){ return (l.subject||'—')===subject; });
  var html='<div class="eduSecTitle">'+esc(subject)+'</div>';
  arr.forEach(function(l){
    html+='<div class="eduLessonRow" data-id="'+esc(l.id)+'">'
      +'<div style="flex:1;"><div class="eduLessonTitle">'+esc(l.title)+'</div>'
      +'<div class="eduLessonMeta">'+(l.createdAt?new Date(l.createdAt).toLocaleDateString():'')+(typeof l.bestScore==='number'&&l.bestScore!==null?' · '+l.bestScore+'%':'')+'</div></div>'
      +'<button class="eduDelBtn" data-del="'+esc(l.id)+'" title="'+esc(T('del'))+'"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button></div>';
  });
  body.innerHTML=html;
  body.querySelectorAll('.eduLessonRow').forEach(function(row){
    row.onclick=function(e){
      if(e.target.closest('[data-del]')) return;
      var id=row.getAttribute('data-id');
      body.innerHTML='<div class="eduBusyBox"><div class="eduSpin"></div></div>';
      getLesson(id).then(function(l){ showLesson(l,function(){ listLessons().then(function(r){ showLessons(subject,r.lessons||[]); }); }); })
        .catch(function(err){ alert(err.message||T('err')); showHome(); });
    };
  });
  body.querySelectorAll('[data-del]').forEach(function(btn){
    btn.onclick=function(e){
      e.stopPropagation();
      if(!confirm(T('confirmDel'))) return;
      deleteLesson(btn.getAttribute('data-del')).then(function(){
        listLessons().then(function(r){
          var left=(r.lessons||[]).filter(function(l){return (l.subject||'—')===subject;});
          if(left.length) showLessons(subject,r.lessons||[]); else showHome();
        });
      });
    };
  });
}
/* ---------- lesson view (tabs) ---------- */
function showLesson(lesson,backFn){
  setBack(true); navStack=[backFn||showHome];
  var html='<div class="eduSecTitle" style="margin-top:0;">'+esc(lesson.title)+'</div>'
    +'<div class="eduTabs">'
    +'<button class="eduTab on" data-tab="sum">'+esc(T('summaryTab'))+'</button>'
    +'<button class="eduTab" data-tab="cards">'+esc(T('cardsTab'))+' ('+(lesson.flashcards||[]).length+')</button>'
    +'<button class="eduTab" data-tab="quiz">'+esc(T('quizTab'))+' ('+(lesson.quiz||[]).length+')</button>'
    +'<button class="eduTab" data-tab="lab">'+esc(T('labTab'))+'</button>'
    +(window.__eduPlus?'<button class="eduTab" data-tab="tutor">'+esc(eduL('💬 اسأل المعلّم','💬 Ask the tutor'))+'</button>':'')
    +'</div><div id="eduTabPane"></div>';
  body.innerHTML=html;
  var pane=document.getElementById('eduTabPane');
  function activate(tab){
    body.querySelectorAll('.eduTab').forEach(function(b){ b.classList.toggle('on',b.getAttribute('data-tab')===tab); });
    if(tab==='sum'){
      pane.innerHTML='<div class="eduSummary">'+md(lesson.summary)+'</div>';
      if(window.__eduPlus&&window.__eduPlus.listenBtn) window.__eduPlus.listenBtn(pane,lesson.summary);
    }
    else if(tab==='tutor'&&window.__eduPlus) window.__eduPlus.tutor(pane,{id:lesson.id,title:lesson.title,summary:lesson.summary});
    else if(tab==='cards') renderCards(pane,lesson);
    else if(tab==='lab') renderLab(pane,lesson);
    else renderQuiz(pane,lesson);
  }
  body.querySelectorAll('.eduTab').forEach(function(b){ b.onclick=function(){ activate(b.getAttribute('data-tab')); }; });
  activate('sum');
}
/* v-edu-questions: درس وصل ببطاقات (0) واختبار (0) — شقّ الأسئلة تعثر وقتها.
   بدل شرطة ميتة: زر يولّد الأسئلة وحدها من الملخص الموجود ويحفظها. */
function eduRegenQuestions(pane,lesson,tab){
  function TL(ar,en){ return eduL(ar,en); }
  pane.innerHTML='<div class="eduCenter" style="padding:16px 6px;"><p style="font-size: var(--fs-3);line-height:1.8;">'+esc(TL('لم تصل أسئلة هذا الدرس — ولّدها الآن من الملخص خلال نحو دقيقة.','Questions did not arrive — generate them from the summary in about a minute.'))+'</p>'
    +'<button class="eduPrimary" id="eduRegenQsBtn">'+esc(TL('✨ ولّد الأسئلة الآن','✨ Generate questions'))+'</button></div>';
  var b=document.getElementById('eduRegenQsBtn');
  if(b) b.onclick=function(){
    pane.innerHTML='<div class="eduBusyBox"><div class="eduSpin"></div><div style="font-size: var(--fs-3);">'+esc(TL('⏳ نولّد البطاقات والاختبار…','⏳ Generating cards and quiz…'))+'</div></div>';
    api({action:'questions',summary:lesson.summary,lang:appLang(),nativeLang:eduNativeLang(),examLang:eduExamLang()})
      .then(function(j){
        if(!j||!Array.isArray(j.quiz)||!j.quiz.length) throw new Error(TL('تعذر التوليد — أعد المحاولة.','Generation failed — try again.'));
        lesson.flashcards=j.flashcards||[]; lesson.quiz=j.quiz||[]; lesson.written=j.written||[];
        /* v-audit-edu (srv-edu-bots-6): كان بلا catch — فشل الحفظ رفضٌ غير معالَج وتضيع الأسئلة المولَّدة من حصّة اليوم */
        persistLesson(lesson).catch(function(){ eduKeepLocal(lesson); });
        showLesson(lesson);
      })
      .catch(function(e){
        pane.innerHTML='<div class="eduCenter"><p style="color:#f87171;font-size: var(--fs-3);line-height:1.8;">'+esc(e.message||T('err'))+'</p>'
          +'<button class="eduPrimary" id="eduRegenQsRetry">'+esc(T('retry'))+'</button></div>';
        var r=document.getElementById('eduRegenQsRetry'); if(r) r.onclick=function(){ eduRegenQuestions(pane,lesson,tab); };
      });
  };
}
/* ---------- flashcards ---------- */
function renderCards(pane,lesson){
  /* v-edu-hub-polish (تدقيق ١٨–١٩ أكتوبر): «أراجعه» كانت تُلحق البطاقة بالدرس نفسه فتصير النتيجة 8/9 والدرس ٨ —
     الطابور نسخة، والإجماليّ عدد بطاقات الدرس */
  var base=lesson.flashcards||[], total=base.length, cards=base.slice(); var i=0,known=0,flipped=false;
  if(!cards.length){ eduRegenQuestions(pane,lesson,'cards'); return; }
  function draw(){
    if(i>=cards.length){
      pane.innerHTML='<div class="eduCenter"><div class="eduScoreBig">'+known+'/'+total+'</div><p>'+esc(T('cardsDone'))+'</p>'
        +'<button class="eduPrimary" id="eduCardsAgain">'+esc(T('review'))+'</button></div>';
      document.getElementById('eduCardsAgain').onclick=function(){ cards=base.slice();i=0;known=0;flipped=false;draw(); };
      saveProgress(lesson.id,{cardsKnown:known});
      return;
    }
    var c=cards[i];
    pane.innerHTML='<div style="text-align:center;font-size:12px;opacity:.65;margin-bottom:10px;">'+(i+1)+' / '+cards.length+'</div>'
      +'<div class="eduCardStage"><div class="eduCard'+(flipped?' flipped':'')+'" id="eduCardEl">'
      +'<div class="eduCardFace eduCardFront">'+esc(c.q)+'</div>'
      +'<div class="eduCardFace eduCardBack">'+esc(c.a)+'</div></div></div>'
      +'<div class="eduHintTxt">'+esc(T('tapFlip'))+'</div>'
      +'<div class="eduCardBtns"><button class="eduKnowBtn" id="eduKnow">'+esc(T('know'))+'</button>'
      +'<button class="eduReviewBtn" id="eduRev">'+esc(T('review'))+'</button></div>';
    document.getElementById('eduCardEl').onclick=function(){ flipped=!flipped; this.classList.toggle('flipped',flipped); };
    /* v-edu-srs: كلّ حكم «أعرفه/أراجعه» يجدول البطاقة للمراجعة المتباعدة (edu-plus.js) */
    function srs(ok){ try{ if(window.__eduPlus&&window.__eduPlus.srsMark) window.__eduPlus.srsMark(lesson,c,ok); }catch(e){ __swallow(e,'edu:srs'); } }
    document.getElementById('eduKnow').onclick=function(){ srs(true); known++; i++; flipped=false; draw(); };
    document.getElementById('eduRev').onclick=function(){ srs(false); cards.push(cards[i]); i++; flipped=false; draw(); };
  }
  draw();
}
/* ---------- quiz ---------- */
function renderQuiz(pane,lesson){
  var all=(lesson.quiz||[]).slice();
  var written=(lesson.written||[]).slice();
  if(!all.length){ eduRegenQuestions(pane,lesson,'quiz'); return; }

  var LEVELS=['basic','mid','advanced'];
  var LABEL={basic:T2('أساسي','Basic'),mid:T2('متوسط','Intermediate'),advanced:T2('متقدّم','Advanced')};
  function T2(ar,en){ return eduL(ar,en); }

  /* Legacy lessons saved before levels existed carry no `level` — treat the
     whole set as one "mid" pool so old lessons still work unchanged. */
  var byLevel={basic:[],mid:[],advanced:[]};
  var tagged=false;
  all.forEach(function(q){
    var lv=(q.level||'').toLowerCase();
    if(LEVELS.indexOf(lv)>-1){ byLevel[lv].push(q); tagged=true; }
    else byLevel.mid.push(q);
  });

  var ROUND=5;
  var level=tagged?'mid':'mid';           /* start mid: never insult, never crush */
  var used={basic:0,mid:0,advanced:0};
  var stats={basic:{right:0,total:0},mid:{right:0,total:0},advanced:{right:0,total:0}};
  var round=[], i=0, roundRight=0;

  function nextRound(){
    var pool=byLevel[level].slice(used[level]);
    if(!pool.length){
      /* level exhausted — slide to any level that still has questions */
      var alt=LEVELS.filter(function(l){ return byLevel[l].length>used[l]; });
      if(!alt.length){ finish(); return false; }
      level=alt[alt.length-1];
      pool=byLevel[level].slice(used[level]);
    }
    round=pool.slice(0,ROUND);
    used[level]+=round.length;
    i=0; roundRight=0;
    return true;
  }

  function pct(o){ return o.total?Math.round(o.right/o.total*100):null; }

  function finish(){
    var s3={};
    LEVELS.forEach(function(l){ var v=pct(stats[l]); if(v!==null) s3[l]=v; });
    var done=LEVELS.filter(function(l){ return stats[l].total; });
    var overallR=0,overallT=0;
    done.forEach(function(l){ overallR+=stats[l].right; overallT+=stats[l].total; });
    var overall=overallT?Math.round(overallR/overallT*100):0;

    var html='<div class="eduCenter"><div style="font-size: var(--fs-3);opacity:.7;">'+esc(T('yourScore'))+'</div>'
      +'<div class="eduScoreBig">'+overall+'%</div>'
      +'<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:14px 0 4px;">';
    LEVELS.forEach(function(l){
      var v=s3[l];
      if(v===undefined) return;
      var col=v>=80?'#2e9e6b':(v>=50?'#c98a10':'#c0453f');
      html+='<div style="min-width:96px;padding:10px 12px;border-radius:var(--r-3);background:rgba(127,127,127,.10);">'
        +'<div style="font-size: var(--fs-5);opacity:.75;margin-bottom:4px;">'+esc(LABEL[l])+'</div>'
        +'<div style="font-size: var(--fs-1);font-weight: var(--w-bold);color:'+col+';">'+v+'%</div></div>';
    });
    html+='</div>';

    /* The weakest level is the actual advice — say it plainly. */
    var weak=null;
    done.forEach(function(l){ if(weak===null||s3[l]<s3[weak]) weak=l; });
    if(weak!==null&&s3[weak]<70){
      html+='<p style="font-size: var(--fs-3);line-height:1.8;max-width:340px;margin:6px auto 0;">'
        +esc(T2('ركّز مراجعتك على مستوى ','Focus your review on the '))
        +'<b>'+esc(LABEL[weak])+'</b>'
        +esc(T2('.',' level.'))+'</p>'; /* v-edu-hub-polish: «Basiclevel.» كانت ملتصقة */
    }
    html+='<div style="margin-top:16px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">'
      +'<button class="eduPrimary" id="eduRetry">'+esc(T('retry'))+'</button>';
    if(written.length) html+='<button class="eduPrimary" id="eduWritten" style="background:transparent;border:1px solid currentColor;">'+esc(T2('أسئلة مقالية ✍️','Written questions ✍️'))+'</button>';
    html+='</div></div>';
    pane.innerHTML=html;

    document.getElementById('eduRetry').onclick=function(){
      used={basic:0,mid:0,advanced:0};
      stats={basic:{right:0,total:0},mid:{right:0,total:0},advanced:{right:0,total:0}};
      level='mid'; if(nextRound()) draw();
    };
    var wb=document.getElementById('eduWritten');
    if(wb) wb.onclick=function(){ renderWritten(pane,lesson,written); };

    saveProgress(lesson.id,{bestScore:overall,scores:s3});
  }

  function draw(){
    if(i>=round.length){
      /* 4+/5 → step up, <3/5 → step down. Otherwise stay. */
      var idx=LEVELS.indexOf(level);
      if(roundRight>=4&&idx<2) level=LEVELS[idx+1];
      else if(roundRight<3&&idx>0) level=LEVELS[idx-1];
      var remaining=LEVELS.some(function(l){ return byLevel[l].length>used[l]; });
      if(!remaining){ finish(); return; } /* v-edu-plus: بلا سقف ١٥ — كلّ أسئلة الدرس متاحة */
      if(!nextRound()) return;
    }
    var q=round[i];
    var html='<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;opacity:.7;margin-bottom:8px;">'
      +'<span>'+(i+1)+' / '+round.length+'</span>'
      +'<span style="padding:3px 9px;border-radius:var(--r-4);background:rgba(127,127,127,.14);">'+esc(LABEL[level])+'</span></div>'
      +'<div style="font-size: var(--fs-2);font-weight: var(--w-bold);margin-bottom:14px;line-height:1.7;">'+esc(q.q)+'</div>';
    (q.options||[]).forEach(function(o,idx){ html+='<button class="eduQOpt" data-idx="'+idx+'">'+esc(o)+'</button>'; });
    html+='<div id="eduExpl"></div><div style="text-align:center;margin-top:14px;"><button class="eduPrimary" id="eduNextQ" style="display:none;">'+esc(T('next'))+'</button></div>';
    pane.innerHTML=html;

    var answered=false;
    pane.querySelectorAll('.eduQOpt').forEach(function(btn){
      btn.onclick=function(){
        if(answered) return; answered=true;
        var idx=parseInt(btn.getAttribute('data-idx'),10);
        pane.querySelectorAll('.eduQOpt').forEach(function(b,bi){
          if(bi===q.correct) b.classList.add('right');
          else if(bi===idx) b.classList.add('wrong');
          b.style.cursor='default';
        });
        var ok=(idx===q.correct);
        if(ok){ roundRight++; stats[level].right++; }
        stats[level].total++;
        var ex='';
        /* v-edu-hub-polish (تدقيق ١٨–١٩ أكتوبر): شرح الدرس العربيّ في الواجهة الإنجليزيّة كان ترقيمه بالجهة الخاطئة —
           كلّ سطر باتّجاه نصّه، واسم القسم معزول عن «Review: » */
        if(q.explain) ex+='<div dir="auto">💡 '+esc(q.explain)+'</div>';
        /* Wrong answer points back into the summary, not just "incorrect". */
        if(!ok&&q.section) ex+='<div dir="auto">📌 '+esc(T2('راجع: ','Review: '))+'<b><bdi>'+esc(q.section)+'</bdi></b></div>';
        if(ex) document.getElementById('eduExpl').innerHTML='<div class="eduExplain">'+ex+'</div>';
        document.getElementById('eduNextQ').style.display='';
      };
    });
    document.getElementById('eduNextQ').onclick=function(){ i++; draw(); };
  }

  if(nextRound()) draw();
}

/* ---------- 🧪 v-edu-lab: الدرس الحي — تجربة تفاعلية مولّدة من الدرس ---------- */
function renderLab(pane,lesson){
  function TL(ar,en){ return eduL(ar,en); }
  function showFrame(html){
    pane.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap;">'
      +'<span style="font-size:12.5px;opacity:.75;">'+esc(TL('العب بالمفهوم بيدك — كل الأزرار داخل التجربة تعمل','Play with the concept — everything inside is interactive'))+'</span>'
      +'<button class="eduPrimary" id="eduLabRedo" style="padding:7px 12px;font-size:12px;background:transparent;border:1px solid currentColor;">'+esc(TL('🔄 توليد تجربة جديدة','🔄 Regenerate'))+'</button></div>';
    var fr=document.createElement('iframe');
    fr.setAttribute('sandbox','allow-scripts');
    fr.style.cssText='width:100%;height:min(70vh,620px);border:1px solid rgba(212,175,55,.35);border-radius:14px;background:#0b0b0f;display:block;';
    if(typeof omranSandboxWrite==='function') omranSandboxWrite(fr,html); else fr.srcdoc=html; // v-sandbox-origin: وثيقة المعاينة بسياستها الخاصّة
    pane.appendChild(fr);
    var rb=document.getElementById('eduLabRedo');
    if(rb) rb.onclick=function(){ build(true); };
  }
  function build(force){
    pane.innerHTML='<div class="eduBusyBox"><div class="eduSpin"></div><div style="font-size: var(--fs-3);">'+esc(TL('🧪 نبني تجربتك الحية… تحتاج دقيقة إلى دقيقتين — تستاهل الانتظار','🧪 Building your live lab… takes one to two minutes'))+'</div></div>';
    api({action:'lab',id:lesson.id,title:lesson.title,subject:lesson.subject,summary:lesson.summary,lang:appLang(),nativeLang:eduNativeLang(),force:force||undefined})
      .then(function(j){
        if(!j||!j.html) throw new Error(TL('وصلت تجربة فارغة — أعد المحاولة.','Empty lab returned — try again.'));
        lesson.__labHtml=j.html;
        /* v-edu-plus: الضيف بلا خزن على الخادم — تُحفظ التجربة مع الدرس محلّيًّا فلا تُولَّد (وتُحتسب) كلّ فتحة */
        if(!getToken()){ try{ var arr=localLessons(); arr.forEach(function(x){ if(x.id===lesson.id) x.__labHtml=j.html; }); saveLocalLessons(arr); }catch(e){ __swallow(e,'save:edu-lab'); } }
        showFrame(j.html);
      })
      .catch(function(e){
        pane.innerHTML='<div class="eduCenter"><p style="color:#f87171;font-size: var(--fs-3);line-height:1.8;">'+esc(e.message||T('err'))+'</p>'
          +'<button class="eduPrimary" id="eduLabRetry">'+esc(T('retry'))+'</button></div>';
        var b=document.getElementById('eduLabRetry'); if(b) b.onclick=function(){ build(force); };
      });
  }
  if(lesson.__labHtml){ showFrame(lesson.__labHtml); return; }
  /* v-edu-hub-polish (تدقيق ١٨–١٩ أكتوبر): التجربة المبنيّة محفوظة للمسجَّل على الخادم، لكنّنا لم نسأل عنها إلّا بعد «ابنِ» —
     فعند إعادة فتح الدرس نسأل بـcachedOnly (بلا حصّة ولا نموذج) قبل عرض زرّ البناء */
  if(getToken()){
    pane.innerHTML='<div class="eduBusyBox" id="eduLabWait"><div class="eduSpin"></div></div>';
    var still=function(){ return !!document.getElementById('eduLabWait'); }; /* انتقل لتبويب آخر: لا نكتب فوقه */
    api({action:'lab',id:lesson.id,cachedOnly:true})
      .then(function(j){ if(j&&j.html) lesson.__labHtml=j.html; if(!still()) return; if(j&&j.html) showFrame(j.html); else intro(); })
      .catch(function(e){ __swallow(e,'edu:lab-cached'); if(still()) intro(); });
    return;
  }
  intro();
  function intro(){
  pane.innerHTML='<div class="eduCenter" style="padding:18px 6px;">'
    +'<div style="font-size:40px;margin-bottom:10px;">🧪</div>'
    +'<p style="font-size: var(--fs-2);font-weight: var(--w-bold);margin:0 0 8px;">'+esc(T('labTab'))+'</p>'
    +'<p style="font-size: var(--fs-3);line-height:1.9;max-width:380px;margin:0 auto 16px;opacity:.85;">'
    +esc(TL('نحوّل هذا الدرس إلى تجربة تفاعلية تلعب فيها بالمفهوم بيدك: منزلقات وأزرار ترى نتيجتها فورًا، ثم وضع تحدٍّ بنقاط. الدرس الذي تلعبه لا تنساه.',
            'We turn this lesson into an interactive lab: sliders and buttons with instant results, then a challenge mode with points. A lesson you play, you never forget.'))+'</p>'
    +'<button class="eduPrimary" id="eduLabBuild">'+esc(TL('✨ ابنِ تجربتي الحية','✨ Build my live lab'))+'</button></div>';
  var bb=document.getElementById('eduLabBuild'); if(bb) bb.onclick=function(){ build(false); };
  }
}

/* ---------- written questions graded by the model against a rubric ---------- */
function renderWritten(pane,lesson,written){
  var i=0;
  function draw(){
    if(i>=written.length){
      pane.innerHTML='<div class="eduCenter"><div style="font-size:34px;margin-bottom:10px;">✍️</div>'
        +'<p style="font-size: var(--fs-2);">'+esc(TW('أنهيت الأسئلة المقالية.','You finished the written questions.'))+'</p>'
        +'<button class="eduPrimary" id="eduBackQuiz">'+esc(TW('رجوع','Back'))+'</button></div>';
      document.getElementById('eduBackQuiz').onclick=function(){ renderQuiz(pane,lesson); };
      return;
    }
    var w=written[i];
    /* v-edu-hub-polish: «· ✍️» كانت تبقى نقطة يتيمة «·3/1» بعد نزع الإيموجي (v-clean-ui) */
    pane.innerHTML='<div style="font-size:12px;opacity:.7;margin-bottom:8px;">'+(i+1)+' / '+written.length+'</div>'
      +'<div style="font-size: var(--fs-2);font-weight: var(--w-bold);margin-bottom:12px;line-height:1.7;">'+esc(w.q)+'</div>'
      +'<textarea id="eduAns" rows="6" placeholder="'+esc(TW('اكتب إجابتك هنا…','Write your answer here…'))+'" '
      +'style="width:100%;box-sizing:border-box;padding:12px;border-radius:var(--r-2);border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit;line-height:1.8;resize:vertical;"></textarea>'
      +'<div style="text-align:center;margin-top:12px;"><button class="eduPrimary" id="eduGrade">'+esc(TW('صحّح إجابتي','Grade my answer'))+'</button></div>'
      +'<div id="eduGradeOut"></div>';
    document.getElementById('eduGrade').onclick=function(){ grade(w,document.getElementById('eduAns').value,null); };
  }

  function TW(ar,en){ return eduL(ar,en); }

  function grade(w,answer,dispute){
    var out=document.getElementById('eduGradeOut');
    var btn=document.getElementById('eduGrade');
    if(!answer||!answer.trim()){ out.innerHTML='<div class="eduExplain">'+esc(TW('اكتب إجابتك أولًا.','Write your answer first.'))+'</div>'; return; }
    if(btn){ btn.disabled=true; btn.textContent=TW('جارٍ التصحيح…','Grading…'); }
    api({action:'grade',question:w.q,rubric:w.rubric||[],answer:answer,dispute:dispute||undefined})
      .then(function(j){
        var g=j.grade||{};
        var col=g.score>=8?'#2e9e6b':(g.score>=5?'#c98a10':'#c0453f');
        var html='<div style="margin-top:16px;padding:14px;border-radius:var(--r-3);background:rgba(127,127,127,.10);">'
          +'<div style="font-size: var(--fs-1);font-weight: var(--w-bold);color:'+col+';margin-bottom:10px;">'+g.score+' / '+g.max+'</div>';
        if((g.covered||[]).length){
          html+='<div style="font-size: var(--fs-3);line-height:1.9;margin-bottom:8px;"><b>✅ '+esc(TW('أصبتَ في:','You covered:'))+'</b><ul style="margin:4px 0 0;padding-inline-start:20px;">';
          g.covered.forEach(function(c){ html+='<li>'+esc(c)+'</li>'; }); html+='</ul></div>';
        }
        if((g.missing||[]).length){
          html+='<div style="font-size: var(--fs-3);line-height:1.9;margin-bottom:8px;"><b>⚠️ '+esc(TW('نقصك:','You missed:'))+'</b><ul style="margin:4px 0 0;padding-inline-start:20px;">';
          g.missing.forEach(function(c){ html+='<li>'+esc(c)+'</li>'; }); html+='</ul></div>';
        }
        if(g.feedback) html+='<p style="font-size: var(--fs-3);line-height:1.8;margin:8px 0 0;">'+esc(g.feedback)+'</p>';
        if(g.review) html+='<p style="font-size:13px;opacity:.8;margin:8px 0 0;">📌 '+esc(TW('راجع: ','Review: '))+'<b>'+esc(g.review)+'</b></p>';
        /* The model is not infallible — always show the rubric it judged
           against, and let the student contest the result. */
        if((g.rubric||[]).length){
          html+='<details style="margin-top:10px;"><summary style="font-size:12px;opacity:.75;cursor:pointer;">'+esc(TW('على أي أساس صُحِّحت إجابتي؟','What was I graded against?'))+'</summary>'
            +'<ul style="font-size:12px;line-height:1.9;margin:6px 0 0;padding-inline-start:20px;opacity:.85;">';
          g.rubric.forEach(function(r){ html+='<li>'+esc(r)+'</li>'; });
          html+='</ul></details>';
        }
        html+='<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">'
          +'<button class="eduPrimary" id="eduNextW">'+esc(i===written.length-1?TW('إنهاء','Finish'):TW('التالي','Next'))+'</button>'
          +'<button class="eduPrimary" id="eduDispute" style="background:transparent;border:1px solid currentColor;">'+esc(TW('راجع تصحيحي','Contest this'))+'</button>'
          +'</div><p style="font-size: var(--fs-5);opacity:.6;margin:10px 0 0;">'+esc(TW('هذا تقدير للمذاكرة، وليس درجة رسمية.','This is a study estimate, not an official grade.'))+'</p></div>';
        out.innerHTML=html;
        if(btn){ btn.disabled=false; btn.textContent=TW('صحّح إجابتي','Grade my answer'); }
        document.getElementById('eduNextW').onclick=function(){ i++; draw(); };
        document.getElementById('eduDispute').onclick=function(){
          var why=prompt(TW('لماذا ترى أن التصحيح غير منصف؟','Why do you think the grading was unfair?'));
          if(why&&why.trim()) grade(w,document.getElementById('eduAns').value,why.trim());
        };
      })
      .catch(function(e){
        out.innerHTML='<div class="eduExplain">'+esc(e.message||TW('تعذّر التصحيح.','Grading failed.'))+'</div>';
        if(btn){ btn.disabled=false; btn.textContent=TW('صحّح إجابتي','Grade my answer'); }
      });
  }
  draw();
}
/* ---------- processing (upload / paste) ---------- */
function showBusy(){ setBack(false); body.innerHTML='<div class="eduBusyBox"><div class="eduSpin"></div><div style="font-size: var(--fs-3);">'+esc(T('analyzing'))+'</div></div>'; }
/* Language bridge: the student may study in one language and be examined in
   another. Native language follows the app UI; exam language is chosen once
   and remembered. Empty exam language = same as native, i.e. bridge off. */
/* One-line control: "I study in X but my exam is in Y". Off by default —
   only students who actually need the bridge ever see a difference. */
var EDU_EXAM_LANGS=[['','—'],['ar','العربية'],['en','English'],['fr','Français'],['hi','हिन्दी'],['ur','اردو'],['ml','മലയാളം'],['bn','বাংলা'],['id','Bahasa'],['tr','Türkçe'],['es','Español'],['zh','中文'],['ru','Русский']];
function eduExamLangControl(){
  var cur=eduExamLang();
  var label=eduL('لغة امتحاني','My exam language');
  var hint=eduL('الشرح بلغتك، والمصطلحات بلغة الامتحان.','Explanations stay in your language; terms follow the exam.');
  var h='<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:14px 0 2px;font-size: var(--fs-3);">'
    +'<span style="opacity:.85;">'+esc(label)+'</span>'
    +'<select id="eduExamLangSel" style="padding:7px 10px;border-radius:var(--r-2);border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit;font-size: var(--fs-3);">';
  EDU_EXAM_LANGS.forEach(function(o){
    h+='<option value="'+esc(o[0])+'"'+(o[0]===cur?' selected':'')+'>'+esc(o[1])+'</option>';
  });
  h+='</select></div><div style="font-size: var(--fs-5);opacity:.6;line-height:1.7;margin-bottom:4px;">'+esc(hint)+'</div>';
  return h;
}
function bindEduExamLang(){
  var el=document.getElementById('eduExamLangSel');
  if(el) el.onchange=function(){ setEduExamLang(el.value); };
}

/* v-audit-edu (srv-edu-bots-1): AL() غير معرّفة خارج IIFE ui-docs.js فكان الـcatch يرجع 'ar' دائمًا — فيكتب الخادم كلّ
   المحتوى بالعربيّة في الـ١٣ لغة الأخرى. لغة الطالب الأمّ = لغة الواجهة نفسها. */
function eduNativeLang(){ return appLang()||'ar'; }
function eduExamLang(){ try{ return localStorage.getItem('edu_exam_lang')||''; }catch(e){ return ''; } }
function setEduExamLang(v){ try{ if(v) localStorage.setItem('edu_exam_lang',v); else localStorage.removeItem('edu_exam_lang'); }catch(e){ __swallow(e, "save:index#10"); } }

/* v655: درس من المنهج — الطالب يختار البلد والمرحلة والصف والمادة واسم الدرس،
   والذكاء الاصطناعي يؤلف شرحًا كاملًا + بطاقات + اختبار عبر action:'explain'. */
function EDU_COUNTRIES(){ return [eduL('الإمارات','UAE'),eduL('السعودية','Saudi Arabia'),eduL('مصر','Egypt'),eduL('الأردن','Jordan'),eduL('الكويت','Kuwait'),eduL('قطر','Qatar'),eduL('البحرين','Bahrain'),eduL('عُمان','Oman'),eduL('العراق','Iraq'),eduL('سوريا','Syria'),eduL('لبنان','Lebanon'),eduL('فلسطين','Palestine'),eduL('اليمن','Yemen'),eduL('المغرب','Morocco'),eduL('الجزائر','Algeria'),eduL('تونس','Tunisia'),eduL('ليبيا','Libya'),eduL('السودان','Sudan'),eduL('منهج بريطاني IGCSE','British curriculum IGCSE'),eduL('منهج أمريكي','American curriculum'),eduL('بكالوريا دولية IB','International Baccalaureate IB')]; }
function showCurriculum(){
  setBack(true); navStack=[showHome];
  /* v-curr-i18n: المفتاح الثالث يمر بقاموس التعليم الـ14 لغة أولًا */
  function W(a,e,k){ if(k){ var v=T(k); if(v!=null && v!==k) return v; } return eduL(a,e); }
  var fld='width:100%;box-sizing:border-box;padding:11px;border-radius:var(--r-2);border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit;font-size:var(--fs-3);';
  var lab='display:block;margin:12px 0 5px;font-size:var(--fs-3);opacity:.85;';
  var stages=[W('ابتدائي','Primary','currStPrimary'),W('إعدادي / متوسط','Middle school','currStMiddle'),W('ثانوي','High school','currStHigh'),W('جامعة','University','currStUni'),W('كلية / معهد','College / institute','currStCollege')];
  var h='<div style="font-size:var(--fs-3);line-height:1.8;opacity:.8;margin-bottom:4px;">'+esc(W('اختر منهجك وبيانات الدرس، وبيتألف لك شرح كامل + بطاقات مراجعة + اختبار.','Pick your curriculum and lesson details — you get a full explanation, flashcards and a quiz.','currIntro'))+'</div>'
   +'<label style="'+lab+'">'+esc(W('البلد / المنهج','Country / curriculum','currCountry'))+'</label>'
   +'<input id="eduCurCountry" list="eduCountryList" placeholder="'+esc(W('مثال: الإمارات','e.g. UAE','currCountryPh'))+'" style="'+fld+'"><datalist id="eduCountryList">'+EDU_COUNTRIES().map(function(c){return '<option value="'+esc(c)+'">';}).join('')+'</datalist>'
   +'<label style="'+lab+'">'+esc(W('المرحلة','Stage','currStage'))+'</label><select id="eduCurStage" style="'+fld+'">'+stages.map(function(st){return '<option value="'+esc(st)+'">'+esc(st)+'</option>';}).join('')+'</select>'
   +'<label style="'+lab+'">'+esc(W('الصف / السنة','Grade / year','currGrade'))+'</label><input id="eduCurGrade" placeholder="'+esc(W('مثال: الصف التاسع أو السنة الثانية','e.g. Grade 9 or 2nd year','currGradePh'))+'" style="'+fld+'">'
   +'<label style="'+lab+'">'+esc(W('المادة','Subject','currSubject'))+'</label><input id="eduCurSubject" placeholder="'+esc(W('مثال: رياضيات، فيزياء، أحياء…','e.g. Math, Physics, Biology…','currSubjectPh'))+'" style="'+fld+'">'
   +'<label style="'+lab+'">'+esc(W('اسم الدرس أو موضوعه','Lesson name or topic','currLesson'))+'</label><input id="eduCurLesson" placeholder="'+esc(W('مثال: المعادلات التربيعية','e.g. Quadratic equations','currLessonPh'))+'" style="'+fld+'">'
   +'<div id="eduCurErr" style="color:#f87171;font-size:var(--fs-4);margin-top:8px;display:none;"></div>'
   +'<button class="eduPrimary" id="eduCurGo" style="margin-top:14px;width:100%;">'+esc(W('✨ ألّف لي الدرس','✨ Generate my lesson','currGo'))+'</button>';
  body.innerHTML=h;
  document.getElementById('eduCurGo').onclick=function(){
    var v=function(id){ var el=document.getElementById(id); return el?String(el.value||'').trim():''; };
    var subj=v('eduCurSubject'), les=v('eduCurLesson');
    var err=document.getElementById('eduCurErr');
    if(!subj||!les){ err.textContent=W('اكتب المادة واسم الدرس على الأقل.','Enter at least the subject and lesson name.','currErr'); err.style.display='block'; return; }
    processContent({country:v('eduCurCountry'),stage:v('eduCurStage'),grade:v('eduCurGrade'),subject:subj,lesson:les,lang:appLang()},'explain');
  };
}
/* ---------- v-edu-upform: نموذج «ارفع محاضرة جديدة» (تصميم المالك ١٦ أكتوبر) ----------
   بطاقة فوق الصفحة بالترتيب نفسه: اسم المحاضرة ← الموضوع ← الفصل الدراسي ← الملف (سحب أو «اختر ملف»، ملفّ أو صور) ← الوصف
   (اختياري) ← «حفظ ورفع». الرفع والتحليل هما المسار القائم نفسه (handleFiles ← processContent)؛ النموذج يضيف ما كتبه الطالب
   فيصير اسمه وموضوعه اسم الدرس ومادّته بدل تخمين النموذج، ويُحفظ الفصل والوصف. بلا قفل باقة: الرفع مفتوح كما كان. */
var EDU_TERMS=['t1','t2','t3','ts'];
function eduTermLabel(k){ return T({t1:'upTerm1',t2:'upTerm2',t3:'upTerm3',ts:'upTermS'}[k]||'')||''; }
function eduYmd(ts){ var d=new Date(ts||0); if(!ts||isNaN(d.getTime())) return ''; function p(n){ return (n<10?'0':'')+n; } return d.getFullYear()+'/'+p(d.getMonth()+1)+'/'+p(d.getDate()); }
function eduUpIcon(){ return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><path d="M12 18v-6"></path><polyline points="9 15 12 12 15 15"></polyline></svg>'; }
function eduUpCss(){
  if(document.getElementById('eduUpCss')) return;
  var st=document.createElement('style'); st.id='eduUpCss';
  st.textContent=''
   +'#eduHubModal .eduUpOv{position:absolute;inset:0;z-index:5;display:flex;align-items:flex-start;justify-content:center;padding:calc(84px + min(var(--omran-sat, env(safe-area-inset-top,0px)), 62px)) 14px 24px;background:rgba(0,0,0,.3);overflow-y:auto;}'
   +'#eduHubModal .eduUpCard{width:100%;max-width:400px;box-sizing:border-box;background:#141414;color:inherit;border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:16px 18px 18px;box-shadow:0 18px 50px rgba(0,0,0,.45);}'
   +'#eduHubModal .eduUpLab{display:block;margin:12px 0 6px;font-weight:var(--w-bold);font-size:var(--fs-3);}'
   +'#eduHubModal .eduUpLab:first-child{margin-top:0;}'
   +'#eduHubModal .eduUpFld{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:transparent;color:inherit;font:inherit;font-size:var(--fs-3);}'
   +'#eduHubModal select.eduUpFld{margin-top:12px;appearance:auto;}'
   +'#eduHubModal textarea.eduUpFld{min-height:96px;resize:vertical;}'
   +'#eduHubModal .eduUpFld.bad{border-color:#f87171;}'
   +'#eduHubModal .eduUpDrop{border:1.5px dashed rgba(255,255,255,.3);border-radius:12px;background:rgba(255,255,255,.04);padding:16px 12px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px;transition:background .15s,border-color .15s;}'
   +'#eduHubModal .eduUpDrop.drag{background:rgba(var(--accent-tint-rgb),.14);border-color:rgba(var(--accent-tint-rgb),.7);}'
   +'#eduHubModal .eduUpDrop.bad{border-color:#f87171;}'
   +'#eduHubModal .eduUpDrop svg{width:40px;height:40px;opacity:.7;}'
   +'#eduHubModal .eduUpPick{padding:7px 14px;border-radius:9px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:inherit;font:inherit;font-size:var(--fs-4);cursor:pointer;}'
   +'#eduHubModal .eduUpFiles{font-size:var(--fs-4);opacity:.75;word-break:break-word;}'
   +'#eduHubModal .eduUpErr{color:#f87171;font-size:var(--fs-4);margin-top:10px;display:none;}'
   +'#eduHubModal .eduUpSave{display:block;width:100%;margin-top:14px;padding:12px;text-align:center;}'
   +'#eduHubModal .eduUpList{border:1px solid rgba(255,255,255,.12);border-radius:16px;overflow:hidden;}'
   +'#eduHubModal .eduUpList .eduUpRow{margin:0;border:none;border-radius:0;border-bottom:1px solid rgba(255,255,255,.08);gap:12px;}'
   +'#eduHubModal .eduUpList .eduUpRow:last-child{border-bottom:none;}'
   +'#eduHubModal .eduUpRow svg{flex:0 0 auto;opacity:.75;}'
   +'#eduHubModal .eduUpRow .eduLessonTitle{overflow-wrap:anywhere;}'
   +'html[data-mode="light"] #eduHubModal .eduUpOv{background:rgba(0,0,0,.12);}'
   +'html[data-mode="light"] #eduHubModal .eduUpCard{background:#ffffff;color:var(--text);border-color:rgba(0,0,0,.08);box-shadow:0 18px 50px rgba(0,0,0,.18);}'
   +'html[data-mode="light"] #eduHubModal .eduUpFld{border-color:rgba(0,0,0,.2);}'
   +'html[data-mode="light"] #eduHubModal .eduUpDrop{border-color:rgba(0,0,0,.28);background:rgba(0,0,0,.04);}'
   +'html[data-mode="light"] #eduHubModal .eduUpPick{border-color:rgba(0,0,0,.2);background:#ffffff;}'
   +'html[data-mode="light"] #eduHubModal .eduUpList{border-color:rgba(0,0,0,.1);background:#ffffff;}'
   +'html[data-mode="light"] #eduHubModal .eduUpList .eduUpRow{border-color:rgba(0,0,0,.08);}'
   +'#eduHubModal .eduUpFld.bad,#eduHubModal .eduUpDrop.bad,html[data-mode="light"] #eduHubModal .eduUpFld.bad,html[data-mode="light"] #eduHubModal .eduUpDrop.bad{border-color:#f87171;}'
   /* v-edu-hub-polish (تدقيق ١٨–١٩ أكتوبر): الحدّ الشبح لـom3-line (بلا-خطوط.css، معرّفان و!important) غلب الأحمر فلا يتلوّن الناقص —
      ثلاثة معرّفات تغلبه، مع توهّج أحمر خفيف بلغة التوهّج */
   +'#eduHubModal .eduUpFld.bad:not(#om3-a#om3-b),#eduHubModal .eduUpDrop.bad:not(#om3-a#om3-b){border-color:#f87171 !important;box-shadow:0 0 0 1px rgba(248,113,113,.55),0 0 12px rgba(248,113,113,.3) !important;}';
  document.head.appendChild(st);
}
function eduUpTypeOk(files){
  var f0=files[0]; if(!f0) return false;
  var n=(f0.name||'').toLowerCase();
  if(/\.(docx|zip|jar|pdf)$/.test(n)||/pdf/.test(f0.type||'')) return true;
  return files.some(function(f){ return /^image\//.test(f.type||''); });
}
function showUploadForm(){
  eduUpCss();
  if(eduUpCloseFn) eduUpCloseFn(); var old=document.getElementById('eduUpOv'); if(old) old.remove();
  var ov=document.createElement('div'); ov.className='eduUpOv'; ov.id='eduUpOv';
  ov.setAttribute('role','dialog'); ov.setAttribute('aria-modal','true'); ov.setAttribute('aria-label',T('upload'));
  ov.setAttribute('dir',isRTL()?'rtl':'ltr');
  var terms=EDU_TERMS.map(function(k){ return '<option value="'+k+'">'+esc(eduTermLabel(k))+'</option>'; }).join('');
  ov.innerHTML='<div class="eduUpCard">'
   +'<label class="eduUpLab" for="eduUpName">'+esc(T('upName'))+'</label>'
   +'<input class="eduUpFld" id="eduUpName" maxlength="160" autocomplete="off" placeholder="'+esc(T('upNamePh'))+'">'
   +'<label class="eduUpLab" for="eduUpSubject">'+esc(T('upSubject'))+'</label>'
   +'<input class="eduUpFld" id="eduUpSubject" maxlength="60" autocomplete="off" list="eduUpSubjList" placeholder="'+esc(T('upSubjectPh'))+'"><datalist id="eduUpSubjList"></datalist>'
   +'<select class="eduUpFld" id="eduUpTerm" aria-label="'+esc(T('upTerm'))+'"><option value="" disabled selected>'+esc(T('upTerm'))+'</option>'+terms+'</select>'
   +'<label class="eduUpLab">'+esc(T('upFile'))+'</label>'
   +'<div class="eduUpDrop" id="eduUpDrop">'+eduUpIcon()
   +'<div>'+esc(T('upDrop'))+'</div>'
   +'<button type="button" class="eduUpPick" id="eduUpPick">'+esc(T('upPick'))+'</button>'
   +'<div class="eduUpFiles" id="eduUpFiles">'+esc(T('uploadSub'))+'</div>'
   +'<input type="file" id="eduUpInput" accept=".pdf,.docx,.zip,image/*" multiple style="display:none;"></div>'
   +'<label class="eduUpLab" for="eduUpDesc">'+esc(T('upDesc'))+'</label>'
   +'<textarea class="eduUpFld" id="eduUpDesc" maxlength="2000" placeholder="'+esc(T('upDescPh'))+'"></textarea>'
   +'<div class="eduUpErr" id="eduUpErr"></div>'
   +'<button class="eduPrimary eduUpSave" id="eduUpSave">'+esc(T('upSave'))+'</button>'
   +'</div>';
  (body.parentNode||modal).appendChild(ov);
  /* تحت زرّ «ارفع محاضرة جديدة» مباشرةً كما في التصميم — الزرّ يبقى ظاهرًا فوق البطاقة */
  try{ var ub=document.getElementById('eduUploadBtn'), ob=ov.getBoundingClientRect(); if(ub){ var ubr=ub.getBoundingClientRect(); if(ubr.bottom>0&&ubr.bottom<window.innerHeight*0.6) ov.style.paddingTop=Math.round(ubr.bottom-ob.top+10)+'px'; } }catch(e){ __swallow(e,'edu:upform-pos'); }
  var picked=[];
  var $=function(id){ return document.getElementById(id); };
  function close(){ document.removeEventListener('keydown',onKey,true); if(ov.parentNode) ov.parentNode.removeChild(ov); if(eduUpCloseFn===close) eduUpCloseFn=null; }
  function onKey(e){ if(e.key==='Escape'&&ov.parentNode){ e.stopPropagation(); close(); } }
  document.addEventListener('keydown',onKey,true);
  eduUpCloseFn=close;
  /* الخلفيّة تغلق فقط حين يبدأ الضغط عليها وينتهي (لا سحب تحديد نصّ إلى خارج البطاقة، ولا النقرة الثانية من نقرتين على الزرّ) */
  var downOnOv=false;
  ov.addEventListener('pointerdown',function(e){ downOnOv=(e.target===ov); });
  ov.addEventListener('click',function(e){ if(e.target===ov&&downOnOv&&!(e.detail>1)) close(); });
  function setFiles(list){
    picked=Array.prototype.slice.call(list||[]);
    var names=picked.map(function(f){ return f.name||''; });
    $('eduUpFiles').textContent=names.length?(names.slice(0,3).join(isRTL()?'، ':', ')+(names.length>3?' +'+(names.length-3):'')):T('uploadSub');
    $('eduUpDrop').classList.remove('bad');
  }
  $('eduUpPick').onclick=function(){ $('eduUpInput').click(); };
  /* v-edu-ios-files: قائمة سفاري حيّة — نسخة مصفوفة قبل تفريغ الحقل */
  $('eduUpInput').onchange=function(){ var sel=Array.prototype.slice.call(this.files||[]); this.value=''; if(sel.length) setFiles(sel); };
  var drop=$('eduUpDrop');
  drop.addEventListener('dragover',function(e){ e.preventDefault(); drop.classList.add('drag'); });
  drop.addEventListener('dragleave',function(){ drop.classList.remove('drag'); });
  drop.addEventListener('drop',function(e){ e.preventDefault(); drop.classList.remove('drag'); var fl=e.dataTransfer&&e.dataTransfer.files; if(fl&&fl.length) setFiles(Array.prototype.slice.call(fl)); });
  /* إفلات على أيّ مكان من البطاقة أو خلفيّتها يذهب للنموذج — وإلّا التقطه مُفلِت المحادثة العامّ (app-09) فصار مرفقًا مخفيًّا للرسالة التالية */
  ov.addEventListener('dragover',function(e){ e.preventDefault(); });
  ov.addEventListener('drop',function(e){ if(e.defaultPrevented) return; e.preventDefault(); var fl=e.dataTransfer&&e.dataTransfer.files; if(fl&&fl.length) setFiles(Array.prototype.slice.call(fl)); });
  listLessons().then(function(r){
    var seen={}, opts='';
    (r.lessons||[]).forEach(function(l){ var s=l&&l.subject; if(s&&!seen[s]){ seen[s]=1; opts+='<option value="'+esc(s)+'">'; } });
    var dl=$('eduUpSubjList'); if(dl) dl.innerHTML=opts;
  }).catch(function(e){ __swallow(e,'edu:upform-subjects'); });
  $('eduUpSave').onclick=function(){
    var v=function(id){ var el=$(id); return el?String(el.value||'').trim():''; };
    var name=v('eduUpName'), subj=v('eduUpSubject'), term=v('eduUpTerm'), desc=v('eduUpDesc');
    var err=$('eduUpErr'), bad=false;
    [['eduUpName',name],['eduUpSubject',subj],['eduUpTerm',term]].forEach(function(p){ var el=$(p[0]); if(el) el.classList.toggle('bad',!p[1]); if(!p[1]) bad=true; });
    if(!picked.length){ drop.classList.add('bad'); bad=true; }
    if(bad){ err.textContent=T('upNeed'); err.style.display='block'; return; }
    if(!eduUpTypeOk(picked)){ drop.classList.add('bad'); err.textContent=T('upBadType'); err.style.display='block'; return; }
    var allImg=picked.every(function(f){ return /^image\//.test(f.type||''); });
    var total=picked.reduce(function(a,f){ return a+(f.size||0); },0);
    if(!allImg&&total>10*1024*1024){ drop.classList.add('bad'); err.textContent=T('tooBig'); err.style.display='block'; return; }
    var meta={ title:name, subject:subj, term:term, note:desc, fileName:(picked[0]&&picked[0].name)||'', src:'upload' };
    close();
    handleFiles(picked,meta);
  };
  setTimeout(function(){ try{ $('eduUpName').focus(); }catch(e){ typeof __swallow === 'function' && __swallow(e, 'edu:1126'); /* guard-ok — التركيز ترف؛ النموذج يعمل بدونه */ } },30);
}
/* «محاضراتك المرفوعة» — المرفوعة من النموذج وحدها (src:'upload')، الأحدث أوّلًا، وتاريخ رفعها؛ الضغط يفتح الدرس */
function renderUploads(lessons){
  var wrap=document.getElementById('eduUpWrap'); if(!wrap) return;
  var ups=(lessons||[]).filter(function(l){ return l&&l.src==='upload'; });
  if(!ups.length){ wrap.innerHTML=''; return; }
  eduUpCss();
  var h='<div class="eduSecTitle">'+esc(T('myUploads'))+'</div><div class="eduUpList">';
  ups.forEach(function(l){
    h+='<div class="eduLessonRow eduUpRow" data-up="'+esc(l.id)+'">'+eduUpIcon()
     +'<div style="flex:1;min-width:0;"><div class="eduLessonTitle">'+esc(l.title)+'</div>'
     +'<div class="eduLessonMeta">'+esc(T('upOn'))+' '+eduYmd(l.createdAt)+(l.term&&eduTermLabel(l.term)?' · '+esc(eduTermLabel(l.term)):'')+'</div></div></div>';
  });
  wrap.innerHTML=h+'</div>';
  wrap.querySelectorAll('[data-up]').forEach(function(row){
    row.onclick=function(){
      var id=row.getAttribute('data-up');
      body.innerHTML='<div class="eduBusyBox"><div class="eduSpin"></div></div>';
      getLesson(id).then(function(l){ showLesson(l,showHome); }).catch(function(err){ alert(err.message||T('err')); showHome(); });
    };
  });
}
function processContent(payload,__act,__meta){
  /* v-edu-upform: ما كتبه الطالب في النموذج (اسم، موضوع، فصل، وصف) يُمرَّر مع الرفع نفسه — لا متغيّرًا عامًّا يمسحه فتح التعليم
     من جديد أثناء تجهيز الملفّ (مراجعة عدائيّة). للتحليل وحده لا لـ«ألّف لي الدرس». */
  var meta=(!__act&&__meta)||null;
  var upInfo=meta?{upTitle:meta.title,upSubject:meta.subject,note:meta.note}:{};
  showBusy();
  api(Object.assign({action:__act||'process',nativeLang:eduNativeLang(),examLang:eduExamLang()},payload,upInfo)).then(function(j){
    var L=j.lesson||{};
    return listLessons().catch(function(){ return {lessons:[]}; }).then(function(r){
      var subs=[]; (r.lessons||[]).forEach(function(x){ if(subs.indexOf(x.subject||'—')<0) subs.push(x.subject||'—'); });
      var subj=(meta&&meta.subject)||L.subject||eduL('عام','General');
      var lesson={
        id:'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),
        subject:subj,
        color:(subs.indexOf(subj)>=0?subs.indexOf(subj):subs.length)%PALETTE.length,
        title:(meta&&meta.title)||L.title||subj, summary:L.summary||'', flashcards:L.flashcards||[], quiz:L.quiz||[],
        written:L.written||[],
        createdAt:Date.now(), bestScore:null, scores:{}, cardsKnown:0
      };
      if(meta){ lesson.src='upload'; lesson.term=meta.term||''; lesson.note=meta.note||''; lesson.fileName=meta.fileName||''; }
      /* v-edu-upload: فشل الحفظ في السحابة (القاعدة ممتلئة) كان يرمي التحليل الجاهز ويعرض «خطأ» — يُحفظ على الجهاز ويُعرض. */
      return persistLesson(lesson).catch(function(){ eduKeepLocal(lesson); }) /* v-audit-edu: معلّق للرفع ويظهر في «موادي» */
        .then(function(){ showLesson(lesson,showHome); });
    });
  }).catch(function(err){
    body.innerHTML='<div class="eduCenter"><p style="color:#f87171;font-size: var(--fs-3);line-height:1.8;">'+esc(err.message||T('err'))+'</p>'
      +'<button class="eduPrimary" id="eduErrBack">'+esc(T('retry'))+'</button></div>';
    document.getElementById('eduErrBack').onclick=showHome;
    setBack(true); navStack=[showHome];
  });
}
function fileToBase64(file){
  return new Promise(function(res,rej){
    var r=new FileReader();
    r.onload=function(){ res(String(r.result).split(',')[1]||''); };
    r.onerror=function(){ rej(new Error(T('err'))); };
    r.readAsDataURL(file);
  });
}
function handleFiles(files,meta){ /* v-edu-upform: meta = بيانات نموذج الرفع، تمرّ مع كلّ فرع حتّى processContent */
  files=Array.prototype.slice.call(files||[]);
  if(!files.length) return;
  var total=files.reduce(function(a,f){return a+f.size;},0);
  // v-edu-upload: الصور تُصغَّر قبل الإرسال — حدّ ١٠ م.ب للملفّات الأخرى فقط (عدّة صور آيفون كانت تُرفض قبل التصغير)
  var allImg=files.every(function(f){ return /^image\//.test(f.type); });
  if(!allImg&&total>10*1024*1024){ alert(T('tooBig')); return; }
  var f0=files[0];
  var name=(f0.name||'').toLowerCase();
  if(/\.docx$/.test(name)){ handleDocx(f0,meta); return; }
  // v412: الأرشيف كان يسقط في «حدث خطأ» بلا دلالة — الآن يُفكّ ويُستخرج نصّه هنا.
  if(/\.(zip|jar)$/.test(name)){ handleArchive(f0,meta); return; }
  if(/pdf/.test(f0.type)||/\.pdf$/.test(name)){
    showBusy();
    eduPdfPayload(f0).then(function(pl){ pl.lang=appLang(); processContent(pl,'',meta); })
      .catch(function(e){ alert(e.message||T('err')); showHome(); });
    return;
  }
  var imgs=files.filter(function(f){ return /^image\//.test(f.type); }).slice(0,10);
  if(!imgs.length){
    // v412: الرسالة العامة «حدث خطأ» كانت تترك المستخدم يظن أن ملفه تالف.
    alert(eduL('نوع الملف غير مدعوم هنا. رفع المحاضرة يقبل: PDF أو DOCX أو ZIP أو صور.\n\n' +
      'أما ملفات الكود والمشاريع فتُرفع من زر 📎 إرفاق داخل المحادثة.',
      'This file type is not supported here. Lecture upload accepts: PDF, DOCX, ZIP or images.\n\n' +
      'Code and project files should be attached with the 📎 attach button inside the chat.'));
    return;
  }
  showBusy();
  eduImagesForUpload(imgs)
    .then(function(arr){ processContent({images:arr,lang:appLang()},'',meta); })
    .catch(function(e){ alert(e.message||T('err')); showHome(); });
}
// بعض نسخ الواجهة القديمة كانت تستدعي الدالة من معالج HTML عام. إبقاء هذا
// الاسم متاحًا يمنع ReferenceError عند تداخل كاش الـPWA أثناء التحديث.
window.handleFiles=handleFiles;
/* v412: فكّ الأرشيف داخل المتصفح واستخراج نصّه للتحليل التعليمي */
function handleArchive(file,meta){
  showBusy();
  function fail(msg){
    body.innerHTML='<div class="eduCenter"><p style="font-size: var(--fs-3);line-height:1.9">'+esc(msg)+'</p>'+
      '<button class="eduPrimary" id="eduErrBack">'+esc(eduL('حسنًا','OK'))+'</button></div>';
    document.getElementById('eduErrBack').onclick=showHome; setBack(true); navStack=[showHome];
  }
  function run(){
    file.arrayBuffer().then(function(buf){ return window.JSZip.loadAsync(buf); })
      .then(function(zip){
        var TEXT=/\.(txt|md|markdown|csv|json|html?|xml|rtf)$/i;
        var names=Object.keys(zip.files).filter(function(n){
          return !zip.files[n].dir && TEXT.test(n) && !/(^|\/)(__MACOSX|node_modules)\//.test(n);
        }).slice(0,25);
        if(!names.length) throw new Error(eduL('لا يوجد نص قابل للقراءة داخل الأرشيف. ارفع PDF أو صورًا للمحاضرة.','No readable text found inside the archive. Upload a PDF or images of the lecture.'));
        return Promise.all(names.map(function(n){
          return zip.files[n].async('string').then(function(t){ return '— '+n+' —\n'+t; });
        })).then(function(parts){ return parts.join('\n\n').slice(0,60000); });
      })
      .then(function(txt){
        if(!txt.trim()) throw new Error(eduL('الأرشيف فارغ من النصوص.','The archive contains no text.'));
        processContent({text:txt,lang:appLang()},'',meta);
      })
      .catch(function(e){ fail(e.message||eduL('تعذّر فتح الأرشيف.','Could not open the archive.')); });
  }
  if(window.JSZip) run();
  else{
    var sc=document.createElement('script');
    sc.src='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
    sc.onload=run; sc.onerror=function(){ fail(eduL('تعذّر تحميل أداة فكّ الضغط. تحقّق من الاتصال.','Could not load the unzip tool. Check your connection.')); };
    document.head.appendChild(sc);
  }
}
function handleDocx(file,meta){
  showBusy();
  function fail(){ body.innerHTML='<div class="eduCenter"><p style="font-size: var(--fs-3);">'+esc(T('docxFail'))+'</p><button class="eduPrimary" id="eduErrBack">OK</button></div>'; document.getElementById('eduErrBack').onclick=showHome; setBack(true); navStack=[showHome]; }
  function run(){
    file.arrayBuffer().then(function(buf){ return window.JSZip.loadAsync(buf); })
      .then(function(zip){ var f=zip.file('word/document.xml'); if(!f) throw new Error('no xml'); return f.async('string'); })
      .then(function(xml){
        var text=xml.replace(/<w:p[ >]/g,'\n<w:p ').replace(/<[^>]+>/g,' ').replace(/[ \t]+/g,' ').replace(/\n\s*/g,'\n').trim();
        if(!text||text.length<20) throw new Error('empty');
        processContent({text:text.slice(0,180000),lang:appLang()},'',meta);
      }).catch(fail);
  }
  if(window.JSZip){ run(); return; }
  var s=document.createElement('script');
  s.src='https://unpkg.com/jszip@3.10.1/dist/jszip.min.js';
  s.onload=run; s.onerror=fail;
  document.head.appendChild(s);
}
/* ---------- integrations (all additive, guarded) ---------- */
/* v306: the dedicated menu button was merged into the single «التعليم» button
   (btnOmranEdu), whose handler calls window.eduHubOpen(). */
window.eduHubOpen=openModal;
/* v-edu-plus: واجهة داخليّة لملفّي الإضافات (edu-plus.js، edu-algo.js) — نفس المحرّك والتنقّل والتخزين */
window.__eduCore={
  body:function(){ return body; }, T:T, eduL:eduL, esc:esc, md:md, api:api, appLang:appLang, isRTL:isRTL,
  setBack:setBack, setNav:function(a){ navStack=a; }, showHome:showHome, showLesson:showLesson,
  listLessons:listLessons, getLesson:getLesson, getToken:getToken, nativeLang:eduNativeLang, bumpStreak:bumpStreak,
  fileToBase64:fileToBase64, localStreak:localStreak,
  showUploadForm:showUploadForm, renderUploads:renderUploads, /* v-edu-upform */
  deleteLesson:deleteLesson /* v-audit-shell (cli-ui-shell-3): حذف الدروس المحدَّدة بالضغط المطوّل (delete-confirm.js) — كانت داخل الـIIFE وحدها */
};
/* first-open announcement */
try{
  if(!localStorage.getItem(LS_INTRO)){
    setTimeout(function(){
      var card=document.getElementById('eduIntroCard'); if(!card) return;
      document.getElementById('eduIntroTxt').textContent=T('intro');
      document.getElementById('eduIntroOpen').textContent=T('introBtn');
      card.setAttribute('dir',isRTL()?'rtl':'ltr');
      card.classList.add('show');
      document.getElementById('eduIntroOpen').onclick=function(){ localStorage.setItem(LS_INTRO,'1'); card.classList.remove('show'); openModal(); };
      document.getElementById('eduIntroClose').onclick=function(){ localStorage.setItem(LS_INTRO,'1'); card.classList.remove('show'); };
    },2500);
  }
}catch(e){ __swallow(e, "save:index#11"); }
/* chat smart hint (purely additive listener) */
try{
  var hintShown=false;
  var HINT_RE=/(لخص|لخّص|اختبرني|بطاقات مراجعة|محاضرة|مذاكرة|ذاكر|امتحان|study|summarize lecture|quiz me)/i;
  /* v-edu-homework: «واجب» في المحادثة → تلميح يفتح «حلّ الواجب» مباشرة (المالك: في المحادثة وفي التعليم، الاثنين) */
  var HW_RE=/(واجب|ورقة عمل|حل السؤال|حلّ السؤال|homework|worksheet)/i;
  /* v-edu-hint-place (تدقيق ١٨–١٩ أكتوبر): البطاقة fixed بـinset-inline وmargin:auto كانت تتوسّط النافذة كلّها (الحاسوب:
     تقطع الفاصل بين لوحة المعاينة والمحادثة)، وbottom:110px الثابت يضعها فوق صندوق الكتابة والإرسال (الجوّال).
     الحاسوب: left/right من مستطيل #chatcol فتتوسّط العمود، وbottom يبقى من CSS (v399). الجوّال: bottom من المساعد
     المشترك window.__omranAboveComposer (app-22) فوق الصندوق المقيس. */
  function placeHint(h){
    try{
      if(!document.documentElement.classList.contains('mobile-ui')){
        var col=document.getElementById('chatcol'), r=col&&col.getBoundingClientRect();
        if(r&&r.width){ h.style.left=Math.round(r.left+14)+'px'; h.style.right=Math.round(window.innerWidth-r.right+14)+'px'; }
        h.style.bottom='';
      } else {
        var p=(typeof window.__omranAboveComposer==='function')?window.__omranAboveComposer(10):null;
        h.style.bottom=p?(p.bottom+'px'):'';
        h.style.left=''; h.style.right='';
      }
    }catch(err){ __swallow(err, "ui:edu-hint-place"); }
  }
  function rePlace(){
    var h=document.getElementById('eduChatHint');
    if(h&&h.classList.contains('show')) placeHint(h);
  }
  window.addEventListener('resize',rePlace);
  /* الإرسال نفسه يغيّر التخطيط بعد ظهور التلميح (تنتهي شاشة الترحيب فتتّسع لوحة المعاينة ويضيق العمود) — نتابع العمود */
  var hintRO=null;
  function watchCol(){
    try{
      if(hintRO||typeof ResizeObserver!=='function') return;
      var col=document.getElementById('chatcol'); if(!col) return;
      hintRO=new ResizeObserver(rePlace);
      hintRO.observe(col);
    }catch(err){ __swallow(err, "ui:edu-hint-watch"); }
  }
  /* الكتابة في الصندوق تُخفي التلميح (تفريغه بعد الإرسال لا يُحتسب كتابة) */
  document.addEventListener('input',function(e){
    try{
      if(!e.target||e.target.id!=='prompt'||!String(e.target.value||'').trim()) return;
      var h=document.getElementById('eduChatHint');
      if(h&&h.classList.contains('show')) h.classList.remove('show');
    }catch(err){ __swallow(err, "ui:edu-hint-type"); }
  },true);
  function maybeHint(txt){
    var hw=!!txt&&HW_RE.test(txt);
    if(hintShown||!txt||!(hw||HINT_RE.test(txt))) return;
    hintShown=true;
    var h=document.getElementById('eduChatHint'); if(!h) return;
    document.getElementById('eduChatHintTxt').textContent=hw?eduL('📷 عندك واجب؟ صوّره في «حلّ الواجب» وخذ التحليل والحلّ كاملًا.','📷 Got homework? Snap it in the homework solver for the full analysis and solution.'):T('hint');
    document.getElementById('eduChatHintBtn').textContent=T('title');
    h.setAttribute('dir',isRTL()?'rtl':'ltr');
    placeHint(h);
    watchCol();
    h.classList.add('show');
    document.getElementById('eduChatHintBtn').onclick=function(){ h.classList.remove('show'); openModal(); if(hw&&window.__eduPlus&&window.__eduPlus.showSolver) window.__eduPlus.showSolver(); };
    setTimeout(function(){ h.classList.remove('show'); },12000);
  }
  document.addEventListener('click',function(e){
    try{ if(e.target&&e.target.closest&&e.target.closest('#btnSend')){ var p=document.getElementById('prompt'); maybeHint(p?p.value:''); } }catch(err){ __swallow(err, "ui:index#12"); }
  },true);
  document.addEventListener('keydown',function(e){
    try{ if(e.key==='Enter'&&!e.shiftKey&&e.target&&e.target.id==='prompt'){ maybeHint(e.target.value); } }catch(err){ __swallow(err, "misc:index#13"); }
  },true);
}catch(e){ __swallow(e, "misc:index#14"); }
renderStreak();
})();
